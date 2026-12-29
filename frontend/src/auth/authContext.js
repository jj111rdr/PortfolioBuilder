// The "who is logged in" context object. AuthProvider fills it; any component
// reads it with useAuth(). (Kept in its own file so AuthProvider.jsx only
// exports a component — that keeps Vite's hot reload happy.)
import { createContext } from "react";

export const AuthContext = createContext(null);
