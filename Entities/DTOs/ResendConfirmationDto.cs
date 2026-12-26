namespace Portfolio_Builder.Entities.DTOs;

// Re-send the confirmation email (e.g. the first one expired or went to spam).
public class ResendConfirmationDto
{
    public string Email { get; set; } = string.Empty;
}
