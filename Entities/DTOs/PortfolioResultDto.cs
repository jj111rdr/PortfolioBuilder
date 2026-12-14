using Portfolio_Builder.Entities.Models;

namespace Portfolio_Builder.Entities.DTOs;

// Outcome of a portfolio operation: either success (with the portfolio)
// or failure (with a reason). Mirrors CreateUserResult.
public class PortfolioResultDto
{
    public bool Succeeded { get; init; }
    public Portfolio? Portfolio { get; init; }
    public string? Error { get; init; }

    public static PortfolioResultDto Success(Portfolio portfolio) =>
        new() { Succeeded = true, Portfolio = portfolio };

    public static PortfolioResultDto Fail(string error) =>
        new() { Succeeded = false, Error = error };
}
