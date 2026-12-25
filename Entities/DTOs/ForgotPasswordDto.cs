namespace Portfolio_Builder.Entities.DTOs;

// Step 1 of reset: the user tells us which email to send a reset link to.
public class ForgotPasswordDto
{
    public string Email { get; set; } = string.Empty;
}
