using System.Text.Json.Nodes;

namespace Portfolio_Builder.Entities.DTOs;

// What a user sends to edit/save their portfolio.
// Content is a JsonNode so the client sends real JSON (not an escaped string);
// the service serializes it back to text for storage.
// Username is deliberately NOT here — it comes from the JWT, so a user can
// only ever edit their own portfolio.
public class UpdatePortfolioDto
{
    public string? Headline { get; set; }
    public JsonNode? Content { get; set; }
}
