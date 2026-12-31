import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { api } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("connectify-user"));
    } catch {
      return null;
    }
  });

  const saveSession = useCallback((data) => {
    localStorage.setItem("connectify-token", data.token);
    localStorage.setItem("connectify-user", JSON.stringify(data.user));
    setUser(data.user);
  }, []);

  const loginWithToken = useCallback(async (token) => {
    localStorage.setItem("connectify-token", token);
    const { data } = await api.get("/users/me");
    localStorage.setItem("connectify-user", JSON.stringify(data));
    setUser(data);
  }, []);

  const updateUser = useCallback((nextUser) => {
    localStorage.setItem("connectify-user", JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  const login = useCallback(async (form) => {
    const { data } = await api.post("/auth/login", form);
    saveSession(data);
  }, [saveSession]);

  const register = useCallback(async (form) => {
    const { data } = await api.post("/auth/register", form);
    saveSession(data);
  }, [saveSession]);

  const logout = useCallback(() => {
    localStorage.removeItem("connectify-token");
    localStorage.removeItem("connectify-user");
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, login, register, loginWithToken, logout, updateUser }),
    [user, login, register, loginWithToken, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
