using System.Text.Json.Nodes;

namespace Portfolio_Builder.Entities.DTOs;

// Outcome of asking the LLM to turn CV text into portfolio Content JSON.
// Mirrors the Succeeded/Error pattern used by PortfolioResultDto.
public class CvParseResultDto
{
    public bool Succeeded { get; set; }
    public JsonNode? Content { get; set; }   // the generated portfolio JSON (null on failure)
    public string? Error { get; set; }

    public static CvParseResultDto Success(JsonNode content) =>
        new() { Succeeded = true, Content = content };

    public static CvParseResultDto Fail(string error) =>
        new() { Succeeded = false, Error = error };
}
