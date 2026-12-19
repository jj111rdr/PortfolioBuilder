// "/admin" — the site admin's (Junaid's) read-only list of all users.
//
// Who gets here: LoginPage sends an admin here right after login.
// Guarding it (two layers):
//   1. In the browser (UX): not logged in -> /login, not admin -> /build.
//   2. On the server (SECURITY): GET /api/AdminUser/get-users requires the
//      "admin" role. If someone fakes their way onto this page, the API
//      answers 403 and we send them to /build — they never see any data.
//
// Deliberately informational only: no delete, no editing other users.
// Top bar: back to Junaid's portfolio ("/") + Log out. No "edit my
// portfolio" link — Junaid edits his own portfolio in code (src/data/*.js).
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import AppTopBar from "../components/common/AppTopBar";
import { getUsers } from "../api/adminApi";
import { clearAuthSession, getStoredUsername, isAdmin } from "../utils/authStorage";
import { formatDateOnly, formatDateTime } from "../utils/dates";
import "./AdminPage.css";

// Link to a user's public page on THIS site (works in dev and in production).
// The DB's PortfolioLink points at the production domain, which isn't live yet.
function publicUrlFor(username) {
  return `${window.location.origin}/PortfolioBuilder/${encodeURIComponent(username)}`;
}

export default function AdminPage() {
  const navigate = useNavigate();
  const username = getStoredUsername();
  const admin = isAdmin();

  const [data, setData] = useState(null); // { totalUsers, users } once loaded
  const [error, setError] = useState("");

  // Layer 1 — the browser-side gate.
  useEffect(() => {
    if (!username) navigate("/login", { replace: true });
    else if (!admin) navigate("/build", { replace: true });
  }, [username, admin, navigate]);

  useEffect(() => {
    if (!username || !admin) return;
    let cancelled = false;

    getUsers()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.name === "SessionExpiredError") {
          navigate("/login", { state: { sessionExpired: true } });
        } else if (err.status === 403) {
          // Layer 2 said no — the server is the one that really decides.
          navigate("/build", { replace: true });
        } else {
          setError(err.message);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [username, admin, navigate]);

  if (!username || !admin) return null;

  function handleLogout() {
    clearAuthSession();
    navigate("/");
  }

  return (
    <div className="admin-page">
      <AppTopBar>
        <Link to="/" className="app-top-bar__link">Junaid's portfolio</Link>
        <button type="button" className="app-top-bar__link" onClick={handleLogout}>
          Log out
        </button>
      </AppTopBar>

      <main className="admin-page__main">
        <p className="admin-page__eyebrow">Admin</p>
        <h1>Users</h1>

        {error && <p className="admin-page__alert" role="alert">{error}</p>}
        {!data && !error && <p className="admin-page__muted">Loading users…</p>}

        {data && (
          <>
            <div className="admin-page__stat">
              <span className="admin-page__stat-number">{data.totalUsers}</span>
              <span className="admin-page__stat-label">
                registered {data.totalUsers === 1 ? "user" : "users"}
              </span>
            </div>

            {data.users.length === 0 ? (
              <p className="admin-page__muted">No one has signed up yet.</p>
            ) : (
              // The wrapper scrolls sideways on small screens instead of
              // squashing 8 columns into a phone's width.
              <div className="admin-page__table-wrap">
                <table className="admin-page__table">
                  <thead>
                    <tr>
                      <th>Username</th>
                      <th>Name</th>
                      <th>Date of birth</th>
                      <th>Gender</th>
                      <th>Email</th>
                      <th>Joined</th>
                      <th>Portfolio</th>
                      <th>Portfolio updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* key = something unique per row, so React can track rows. */}
                    {data.users.map((user) => (
                      <tr key={user.username}>
                        <td className="admin-page__mono">{user.username}</td>
                        <td>{`${user.firstName} ${user.lastName}`.trim()}</td>
                        <td>{formatDateOnly(user.dateOfBirth)}</td>
                        <td>{user.gender || "—"}</td>
                        <td>
                          <a href={`mailto:${user.email}`}>{user.email}</a>
                        </td>
                        <td>{formatDateTime(user.createdAt)}</td>
                        <td>
                          {user.portfolioLink ? (
                            <a
                              href={publicUrlFor(user.username)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={user.portfolioLink}
                            >
                              View ↗
                            </a>
                          ) : (
                            <span className="admin-page__none">—</span>
                          )}
                        </td>
                        <td>{formatDateTime(user.updatedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
