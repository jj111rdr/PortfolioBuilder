namespace Portfolio_Builder.Entities.DTOs;

// The user submits the token from the confirmation link emailed at registration.
public class ConfirmEmailDto
{
    public string Token { get; set; } = string.Empty;
}
