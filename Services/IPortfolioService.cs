namespace Portfolio_Builder.Services;

using Portfolio_Builder.Entities.DTOs;

public interface IPortfolioService
{
    // Creates the portfolio row for the given (logged-in) user.
    // username comes from the JWT, NOT from request input.
    Task<PortfolioResultDto> CreatePortfolioAsync(string username);

    // Fetches one portfolio for public display. Null if it doesn't exist.
    Task<PortfolioResponseDto?> GetPortfolioByUsernameAsync(string username);

    // Edits the given user's portfolio (Headline + Content). username comes
    // from the JWT. Returns the updated portfolio, or null if they have none yet.
    Task<PortfolioResponseDto?> UpdatePortfolioAsync(string username, UpdatePortfolioDto dto);

    // Generates portfolio Content from CV text via the LLM and saves it for the
    // given user, creating the portfolio row if they don't have one yet.
    // Returns the saved portfolio, or an error if the AI step failed.
    Task<PortfolioResultDto> GenerateFromCvAsync(string username, string cvText, CancellationToken ct = default);
}
