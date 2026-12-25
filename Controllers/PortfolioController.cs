using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portfolio_Builder.Entities.DTOs;
using Portfolio_Builder.Services;
using Portfolio_Builder.Services.Helpers;

namespace Portfolio_Builder.Controllers;

[Route("api/[controller]")]
[ApiController]
public class PortfolioController(
    IPortfolioService portfolioService,
    IPdfTextExtractor pdfTextExtractor,
    IHandleImagesService handleImageService) : ControllerBase
{
    // Create the logged-in user's portfolio. The username comes from the JWT
    // (set as ClaimTypes.Name when the token was issued) — NOT from the body,
    // so a user can only ever create their OWN portfolio.
    [Authorize]
    [HttpPost("CreatePortfolio")]
    public async Task<IActionResult> CreatePortfolio()
    {
        var username = User.Identity?.Name;
        if (string.IsNullOrEmpty(username))
        {
            return Unauthorized("No username found in token.");
        }

        var result = await portfolioService.CreatePortfolioAsync(username);
        if (!result.Succeeded)
        {
            return Conflict(result.Error);
        }
        return Ok($"Portfolio created successfully: {result?.Portfolio?.PortfolioLink}");
    }

    // Public: fetch a portfolio by username so it can be displayed.
    [AllowAnonymous]
    [HttpGet("{username}")]
    public async Task<IActionResult> GetPortfolio(string username)
    {
        var portfolio = await portfolioService.GetPortfolioByUsernameAsync(username);
        if (portfolio is null)
        {
            return NotFound($"No portfolio found for '{username}'.");
        }
        return Ok(portfolio);
    }

    // Edit/save the logged-in user's portfolio. The username comes from the JWT,
    // so a user can only ever edit their OWN portfolio (prevents IDOR).
    [Authorize]
    [HttpPut("EditPortfolio")]
    public async Task<IActionResult> UpdatePortfolio(UpdatePortfolioDto dto)
    {
        var username = User.Identity?.Name;
        if (string.IsNullOrEmpty(username))
        {
            return Unauthorized("No username found in token.");
        }

        var updated = await portfolioService.UpdatePortfolioAsync(username, dto);
        if (updated is null)
        {
            return NotFound("No portfolio to update — create one first.");
        }
        return Ok(updated);
    }

    // Upload a CV (PDF) -> extract text -> LLM generates portfolio Content -> save.
    // username comes from the JWT, so a user can only generate their OWN portfolio.
    [Authorize]
    [HttpPost("GenerateFromCv")]
    [RequestSizeLimit(10 * 1024 * 1024)] // 10 MB cap on the upload
    public async Task<IActionResult> GenerateFromCv(IFormFile file, CancellationToken ct)
    {
        var username = User.Identity?.Name;
        if (string.IsNullOrEmpty(username))
        {
            return Unauthorized("No username found in token.");
        }

        if (file is null || file.Length == 0)
        {
            return BadRequest("No file uploaded.");
        }

        // Validate it's a PDF. Check content type AND extension — but never trust the
        // uploaded filename as the only signal (it's attacker-controlled).
        var isPdf = file.ContentType == "application/pdf"
            || Path.GetExtension(file.FileName).Equals(".pdf", StringComparison.OrdinalIgnoreCase);
        if (!isPdf)
        {
            return BadRequest("Only PDF files are supported.");
        }

        // Extract text from the uploaded PDF stream.
        string cvText;
        try
        {
            using var stream = file.OpenReadStream();
            cvText = pdfTextExtractor.ExtractText(stream);
        }
        catch (Exception ex)
        {
            return BadRequest($"Could not read the PDF: {ex.Message}");
        }

        if (string.IsNullOrWhiteSpace(cvText))
        {
            return BadRequest("Couldn't extract any text — is this a scanned/image-only PDF?");
        }

        var result = await portfolioService.GenerateFromCvAsync(username, cvText, ct);
        if (!result.Succeeded)
        {
            // AI/network failure, not the user's fault -> 502 Bad Gateway.
            return StatusCode(StatusCodes.Status502BadGateway, result.Error);
        }

        // Return the saved portfolio in the safe DTO shape (no raw entity).
        var dto = await portfolioService.GetPortfolioByUsernameAsync(username);
        return Ok(dto);
    }

    // Upload one image (profile/experience/project). Returns its public URL, which the
    // frontend then stores in the portfolio JSON via EditPortfolio. [Authorize] = logged-in only.
    [Authorize]
    [HttpPost("UploadImage")]
    [RequestSizeLimit(3 * 1024 * 1024)] // 3 MB cap on the upload
    public async Task<IActionResult> UploadImage(IFormFile file)
    {
        var username = User.Identity?.Name;
        if(string.IsNullOrEmpty(username))
        {
            return Unauthorized("No username found in token.");
        }
        try
        {
            var imageUrl = await handleImageService.UploadImageAsync(file,username);
            return Ok(imageUrl);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
    }
    [Authorize]
    [HttpDelete("DeleteImage")]
    public async Task<IActionResult> DeleteImage(string imageUrl)
    {
        var username = User.Identity?.Name;
        if (string.IsNullOrEmpty(username))
        {
            return Unauthorized("No username found in token.");
        }
        try
        {
            await handleImageService.DeleteImageAsync(imageUrl, username);
            return NoContent();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
    }
}
