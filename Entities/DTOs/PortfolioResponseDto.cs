using System.Text.Json.Nodes;

namespace Portfolio_Builder.Entities.DTOs;

// The safe, public shape of a portfolio returned by the API.
// Note: Content is a JsonNode (not a string) so the API returns the AI body
// as real nested JSON, not an escaped string. It's null until the AI fills it.
public class PortfolioResponseDto
{
    public string Username { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string? Headline { get; set; }
    public string PortfolioLink { get; set; } = string.Empty;
    public JsonNode? Content { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
}
