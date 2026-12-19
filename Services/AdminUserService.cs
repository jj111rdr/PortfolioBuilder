using Microsoft.EntityFrameworkCore;
using Portfolio_Builder.Entities.Data;
using Portfolio_Builder.Entities.DTOs;
using System.Text.Json.Nodes;

namespace Portfolio_Builder.Services
{
    public class AdminUserService(AppDbContext context) : IAdminUserService
    {
        public async Task<UsersListDto> GetUsersListAsync()
        {
            var users = await context.Users.Where(x=>x.Role == "user").OrderBy(x => x.CreatedAt)
            .Select(x => new UserDetailsDto
            {
                Username = x.Username,
                FirstName = x.FirstName,
                LastName = x.LastName,
                DateOfBirth = x.DateOfBirth,
                Gender = x.Gender,
                Email = x.Email,
                CreatedAt = x.CreatedAt,
                PortfolioLink = x.Portfolio != null ? x.Portfolio.PortfolioLink : null,
                UpdatedAt = x.Portfolio != null ? x.Portfolio.UpdatedAt : null
            }).ToListAsync();

            return new UsersListDto
            {
                TotalUsers = users.Count,
                Users = users
            };
        }
    }
}
