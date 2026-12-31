using Microsoft.EntityFrameworkCore;
using Portfolio_Builder.Entities.Data;
using Portfolio_Builder.Entities.DTOs;
using Portfolio_Builder.Entities.Models;
using System.Text.Json.Nodes;

namespace Portfolio_Builder.Services;

public class PortfolioService(
    AppDbContext context,
    IConfiguration configuration,
    ICvParsingService cvParsingService,
    IHandleImagesService handleImageService) : IPortfolioService
{
    public async Task<PortfolioResultDto> CreatePortfolioAsync(string username)
    {
        // The user must exist (we need their name). Normally guaranteed by the
        // token, but check defensively rather than trust the caller.
        var user = await context.Users.FirstOrDefaultAsync(u => u.Username == username);
        if (user is null)
        {
            return PortfolioResultDto.Fail("User not found.");
        }

        // One portfolio per user (DB also enforces this via UQ_Portfolios_Username).
        if (await context.Portfolios.AnyAsync(p => p.Username == username))
        {
            return PortfolioResultDto.Fail("A portfolio already exists for this user.");
        }

        var fullName = $"{user.FirstName} {user.LastName}";

        // Base URL from config, e.g. https://junaidjavedjj.duckdns.org/PortfolioBuilder/
        var baseUrl = configuration["PortfolioBuilder:BaseUrl"]?.TrimEnd('/') ?? string.Empty;
        var portfolioLink = $"{baseUrl}/{username}";

        var newPortfolio = new Portfolio
        {
            Id = Guid.NewGuid(),
            Username = username,
            FullName = fullName,
            PortfolioLink = portfolioLink,
            CreatedAt = DateTime.UtcNow,
            // Headline / Content stay null until the user edits or the AI fills them.
        };

        context.Portfolios.Add(newPortfolio);
        await context.SaveChangesAsync();

        return PortfolioResultDto.Success(newPortfolio);
    }

    public async Task<PortfolioResponseDto?> GetPortfolioByUsernameAsync(string username)
    {
        var portfolio = await context.Portfolios
            .FirstOrDefaultAsync(p => p.Username == username);
        if(portfolio is null)
        {
            return null;
        }
        var portfolioResponse = new PortfolioResponseDto
        {
            Username = portfolio.Username,
            FullName = portfolio.FullName,
            Headline = portfolio.Headline,
            PortfolioLink = portfolio.PortfolioLink,
            Content = string.IsNullOrWhiteSpace(portfolio.Content)
            ? null
            : JsonNode.Parse(portfolio.Content),
            CreatedAt = portfolio.CreatedAt,
            UpdatedAt = portfolio.UpdatedAt,
        };
        return portfolioResponse;
    }

    public async Task<PortfolioResponseDto?> UpdatePortfolioAsync(string username, UpdatePortfolioDto dto)
    {
        // Fetch THIS user's portfolio (username is from the token, not the body),
        // so a user can only ever edit their own.
        var portfolio = await context.Portfolios
            .FirstOrDefaultAsync(p => p.Username == username);
        if (portfolio is null)
        {
            return null; // controller turns this into 404 "create one first"
        }

        portfolio.Headline = dto.Headline;
        // JsonNode -> JSON text for storage. DB's ISJSON check validates it.
        portfolio.Content = dto.Content?.ToJsonString();
        portfolio.UpdatedAt = DateTime.UtcNow;

        await context.SaveChangesAsync();

        return new PortfolioResponseDto
        {
            Username = portfolio.Username,
            FullName = portfolio.FullName,
            Headline = portfolio.Headline,
            PortfolioLink = portfolio.PortfolioLink,
            Content = string.IsNullOrWhiteSpace(portfolio.Content)
                ? null
                : JsonNode.Parse(portfolio.Content),
            CreatedAt = portfolio.CreatedAt,
            UpdatedAt = portfolio.UpdatedAt,
        };
    }

    public async Task<PortfolioResultDto> GenerateFromCvAsync(string username, string cvText, CancellationToken ct = default)
    {
        var user = await context.Users.FirstOrDefaultAsync(u => u.Username == username, ct);
        if (user is null)
        {
            return PortfolioResultDto.Fail("User not found.");
        }

        // Call the LLM FIRST. If it fails, we don't want a half-created portfolio.
        var parsed = await cvParsingService.GenerateContentAsync(cvText, ct);
        if (!parsed.Succeeded || parsed.Content is null)
        {
            return PortfolioResultDto.Fail(parsed.Error ?? "AI generation failed.");
        }

        // Upsert: create the row if this user has no portfolio yet, else update it.
        var portfolio = await context.Portfolios.FirstOrDefaultAsync(p => p.Username == username, ct);
        if (portfolio is null)
        {
            var baseUrl = configuration["PortfolioBuilder:BaseUrl"]?.TrimEnd('/') ?? string.Empty;
            portfolio = new Portfolio
            {
                Id = Guid.NewGuid(),
                Username = username,
                FullName = $"{user.FirstName} {user.LastName}",
                PortfolioLink = $"{baseUrl}/{username}",
                CreatedAt = DateTime.UtcNow,
            };
            context.Portfolios.Add(portfolio);
        }

        // Preserve the user's profile photo across CV re-uploads. The photo lives in the
        // OLD Content JSON (added via edit, not produced by the CV), so capture it BEFORE
        // we overwrite Content. (Per-item images aren't preserved — those items change.)
        string? existingPhoto = null;
        List<string> oldItemImages = [];
        if (!string.IsNullOrWhiteSpace(portfolio.Content))
        {
            existingPhoto = JsonNode.Parse(portfolio.Content)?["photo"]?.ToString();
            oldItemImages = GetItemImageUrls(portfolio.Content);
        }

        // Headline has its own column (matching the Edit API), so lift it OUT of the
        // JSON into Portfolio.Headline and remove it from Content — one source of truth.
        if (parsed.Content is JsonObject contentObj)
        {
            portfolio.Headline = contentObj["headline"]?.ToString();
            contentObj.Remove("headline");

            // Re-attach the preserved profile photo so re-generating doesn't wipe it.
            if (!string.IsNullOrEmpty(existingPhoto))
            {
                contentObj["photo"] = existingPhoto;
            }

            portfolio.Content = contentObj.ToJsonString();
        }
        else
        {
            portfolio.Content = parsed.Content.ToJsonString();
        }

        portfolio.UpdatedAt = DateTime.UtcNow;
        await context.SaveChangesAsync(ct);

        foreach (var url in oldItemImages.Where(u => u != existingPhoto))
        {
            try
            {
                await handleImageService.DeleteImageAsync(url, username);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Image cleanup failed for {url}: {ex.Message}");
            }
        }

        return PortfolioResultDto.Success(portfolio);
    }
    private static List<string> GetItemImageUrls(string? contentJson)
    {
        var urls = new List<string>();
        if (string.IsNullOrWhiteSpace(contentJson)) 
            return urls;

        var root = JsonNode.Parse(contentJson);
        foreach (var section in new[] { "experience", "projects" })
        {
            if (root?[section] is not JsonArray items) 
                continue;
            foreach (var item in items)
            {
                var url = item?["image"]?.ToString();
                if (!string.IsNullOrWhiteSpace(url)) 
                    urls.Add(url);
            }
        }
        return urls;
    }
}
