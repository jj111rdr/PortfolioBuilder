// useAuth() — read the logged-in user from anywhere in the app:
//
//   const { user, isAdmin, login, logout } = useAuth();
//
// A "custom hook" is just a function whose name starts with "use" and that
// calls other hooks (here: useContext). It hides WHERE the data lives.
import { useContext } from "react";
import { AuthContext } from "./authContext";

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth() must be used inside <AuthProvider>.");
  return auth;
}
