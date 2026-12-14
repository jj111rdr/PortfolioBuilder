using Portfolio_Builder.Entities.DTOs;

namespace Portfolio_Builder.Services;

public interface ICvParsingService
{
    // Sends CV text to the LLM and returns validated portfolio Content JSON.
    Task<CvParseResultDto> GenerateContentAsync(string cvText, CancellationToken ct = default);
}
