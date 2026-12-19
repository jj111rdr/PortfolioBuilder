namespace Portfolio_Builder.Entities.DTOs;

public class UsersListDto
{
    public int TotalUsers { get; set; }
    public List<UserDetailsDto> Users { get; set; } = new List<UserDetailsDto>();
}

