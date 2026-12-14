using System.ClientModel;
using System.Text.Json.Nodes;
using OpenAI;
using OpenAI.Chat;
using Portfolio_Builder.Entities.DTOs;

namespace Portfolio_Builder.Services;

// Turns raw CV text into portfolio Content JSON using Groq (OpenAI-compatible).
// We DON'T rely on Groq strict json_schema mode (flaky on gpt-oss). Instead:
//   ask for a JSON object + put the schema in the prompt + validate here.
public class CvParsingService : ICvParsingService
{
    private readonly ChatClient _chat;

    // The exact shape we want back. Kept in sync with Portfolios.Content (04_Alter SQL).
    // Put into the prompt so the model knows the target structure.
    private const string SchemaDescription = """
    {
      "headline": "a short professional title, e.g. 'Senior .NET Engineer' — based on the most recent/senior role",
      "bio": "a 2-3 sentence professional summary written in first person",
      "experience": [
        { "company": "", "role": "", "startDate": "", "endDate": "", "description": "" }
      ],
      "projects": [
        { "name": "", "description": "", "technologies": [""], "url": "" }
      ],
      "skills": [
        { "category": "", "items": [""] }
      ],
      "education": [
        { "institution": "", "degree": "", "startDate": "", "endDate": "" }
      ],
      "achievements": [""]
    }
    """;

    public CvParsingService(IConfiguration config)
    {
        var apiKey = config["Groq:ApiKey"]
            ?? throw new InvalidOperationException("Groq:ApiKey is not configured (set it in user-secrets).");
        var baseUrl = config["Groq:BaseUrl"] ?? "https://api.groq.com/openai/v1";
        var model = config["Groq:Model"] ?? "openai/gpt-oss-20b";

        // The OpenAI SDK talks to any OpenAI-compatible endpoint — just set Endpoint.
        var options = new OpenAIClientOptions { Endpoint = new Uri(baseUrl) };
        _chat = new ChatClient(model, new ApiKeyCredential(apiKey), options);
    }

    public async Task<CvParseResultDto> GenerateContentAsync(string cvText, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(cvText))
        {
            return CvParseResultDto.Fail("CV text was empty — nothing to parse.");
        }

        var systemPrompt = $"""
        You convert a candidate's CV text into a structured JSON portfolio.
        Return ONLY a single JSON object that exactly matches this schema:

        {SchemaDescription}

        Rules:
        - ALWAYS include all seven top-level keys (headline, bio, experience, projects,
          skills, education, achievements), even when a section is empty — use "" or [].
        - Use ONLY information present in the CV. Do NOT invent companies, dates, or skills.
        - Extract EVERY project, skill, job, and qualification you can find — do not stop early.
        - Dates as written in the CV (e.g. "Jan 2022", "2020"). Do not guess.
        - Keep descriptions concise and professional.
        - Output must be valid JSON with no markdown, no code fences, no commentary.
        """;

        try
        {
            var messages = new ChatMessage[]
            {
                new SystemChatMessage(systemPrompt),
                new UserChatMessage($"CV TEXT:\n\n{cvText}")
            };

            // Ask for a JSON object (json_object mode is reliable on Groq).
            var completionOptions = new ChatCompletionOptions
            {
                ResponseFormat = ChatResponseFormat.CreateJsonObjectFormat(),
                Temperature = 0.2f,          // low — faithful extraction, not creativity
                MaxOutputTokenCount = 8000   // room to finish a full CV without truncation
            };

            ChatCompletion completion = await _chat.CompleteChatAsync(messages, completionOptions, ct);

            var raw = completion.Content.Count > 0 ? completion.Content[0].Text : null;
            if (string.IsNullOrWhiteSpace(raw))
            {
                return CvParseResultDto.Fail("The AI returned an empty response.");
            }

            // --- Validate: must parse, must be an object, must have the top-level keys ---
            JsonNode? node;
            try
            {
                node = JsonNode.Parse(raw);
            }
            catch (System.Text.Json.JsonException)
            {
                return CvParseResultDto.Fail("The AI response was not valid JSON.");
            }

            if (node is not JsonObject obj)
            {
                return CvParseResultDto.Fail("The AI response was not a JSON object.");
            }

            // Normalize instead of reject. CV formats vary wildly — a user with no
            // "projects" section is still valid. We backfill any missing/null field
            // with an empty default so every portfolio has a consistent shape and
            // no upload fails just because a section is absent.
            if (obj["headline"] is null)
            {
                obj["headline"] = "";
            }
            if (obj["bio"] is null)
            {
                obj["bio"] = "";
            }
            foreach (var key in new[] { "experience", "projects", "skills", "education", "achievements" })
            {
                if (obj[key] is null)
                {
                    obj[key] = new JsonArray();
                }
            }

            return CvParseResultDto.Success(obj);
        }
        catch (Exception ex)
        {
            // Network error, bad key, rate limit, etc. Fail cleanly — don't crash the request.
            return CvParseResultDto.Fail($"AI request failed: {ex.Message}");
        }
    }
}
