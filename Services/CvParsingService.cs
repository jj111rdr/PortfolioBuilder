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
      "contact": {
        "email": "", "phone": "", "whatsapp": "", "location": "",
        "linkedin": "", "github": "", "website": "",
        "facebook": "", "instagram": "", "twitter": ""
      },
      "experience": [
        { "company": "", "role": "", "startDate": "", "endDate": "", "highlights": ["", ""] },
        { "company": "", "role": "", "startDate": "", "endDate": "", "highlights": ["", ""] }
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

    // Fields of the "contact" object — normalized so each one is always a string.
    private static readonly string[] ContactKeys =
    [
        "email", "phone", "whatsapp", "location",
        "linkedin", "github", "website", "facebook", "instagram", "twitter"
    ];

    public CvParsingService(IConfiguration config)
    {
        var apiKey = config["Groq:ApiKey"]
            ?? throw new InvalidOperationException("Groq:ApiKey is not configured (dev: appsettings.Development.json; production: the Groq__ApiKey environment variable).");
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
        - ALWAYS include all eight top-level keys (headline, bio, contact, experience,
          projects, skills, education, achievements), even when a section is empty — use "" or [].
        - "contact": copy the candidate's OWN contact details exactly as they appear. If a
          "HYPERLINKS IN THE PDF" list is given, prefer those real link targets over the
          visible text (the text can be shortened or differ from the actual URL).
          "website" is a personal site/portfolio (not LinkedIn/GitHub/etc). "twitter" also
          covers X. Fill "whatsapp" only if the CV explicitly marks a number as WhatsApp.
          "location" is the candidate's city/country. Leave any detail not in the CV as "".
        - CRITICAL: each job is its OWN separate object in the "experience" array. If the
          CV lists 3 employers, output 3 separate objects. The SAME applies to projects,
          skills, and education — one array element per distinct item.
        - NEVER repeat a key inside a single object (no two "company" keys in one object).
          A new company/project/degree means a NEW element in the array, not more keys.
        - Use each field ONLY once per object, and use only the fields shown in the schema.
        - Use ONLY information present in the CV. Do NOT invent companies, dates, or skills.
        - Extract EVERY project, skill, job, and qualification you can find — do not stop early.
        - Dates as written in the CV (e.g. "Jan 2022", "2020"). Do not guess.
        - "highlights" is an ARRAY of separate bullet points — ONE responsibility or
          achievement per array item. Do NOT cram everything into one long string.
          Aim for 3-6 concise, professional bullets per job.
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

            // "contact" must be an object whose every field is a string. The model
            // sometimes returns a phone number as a NUMBER or omits fields — fix both.
            if (obj["contact"] is not JsonObject contact)
            {
                contact = new JsonObject();
                obj["contact"] = contact;
            }
            foreach (var key in ContactKeys)
            {
                contact[key] = contact[key] is JsonValue value ? value.ToString().Trim() : "";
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
