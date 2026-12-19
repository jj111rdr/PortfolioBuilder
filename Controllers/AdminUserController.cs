using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portfolio_Builder.Services;
using System.Security.Claims;

namespace Portfolio_Builder.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AdminUserController(IAdminUserService adminUserService) : ControllerBase
    {
        [Authorize(Roles = "admin")]
        [HttpGet("get-users")]
        public async Task<IActionResult> GetUsersList()
        {
            var userList = await adminUserService.GetUsersListAsync();
            return Ok(userList);
        }
    }
}
