import { createContext, useState } from "react";
import api from "../api/axios.js";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("gl_user");
    return stored ? JSON.parse(stored) : null;
  });

  async function login(email, password) {
    const { data } = await api.post("/login", { email, password });
    localStorage.setItem("gl_token", data.token);
    localStorage.setItem("gl_user", JSON.stringify(data.user));
    setUser(data.user);
    return data;
  }

  async function signup(name, email, password) {
    const { data } = await api.post("/signup", { name, email, password });
    localStorage.setItem("gl_token", data.token);
    localStorage.setItem("gl_user", JSON.stringify(data.user));
    setUser(data.user);
    return data;
  }

  function logout() {
    localStorage.removeItem("gl_token");
    localStorage.removeItem("gl_user");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
