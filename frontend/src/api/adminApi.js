// ============================================================
//  ADMIN API — the ONLY place the frontend talks to /api/AdminUser.
//  Read-only by design: the admin view just lists users.
// ============================================================
import { ApiError, authFetch, readError } from "./apiClient";

/**
 * GET /api/AdminUser/get-users  [Authorize(Roles = "admin")]
 * @returns {Promise<{ totalUsers: number, users: object[] }>}  — UsersListDto
 *   (C# PascalCase properties arrive as camelCase JSON: TotalUsers -> totalUsers)
 * @throws ApiError with status 403 if the token isn't an admin's.
 */
export async function getUsers() {
  const response = await authFetch("/api/AdminUser/get-users");

  if (response.status === 403) {
    throw new ApiError("This page is for the site admin only.", 403);
  }
  if (!response.ok) {
    throw new ApiError(
      await readError(response, "Could not load the users list."),
      response.status,
    );
  }
  return response.json();
}
