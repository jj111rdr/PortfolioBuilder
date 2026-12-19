namespace Portfolio_Builder.Entities.DTOs;

public class UserDetailsDto
{
    public string Username { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;

    public string LastName { get; set; } = string.Empty;

    public DateOnly DateOfBirth { get; set; }

    public string Gender { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; }
    public string? PortfolioLink { get; set; } = null;
    public DateTime? UpdatedAt { get; set; }


}

