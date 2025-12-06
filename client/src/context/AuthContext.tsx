import React, { createContext, useContext, useState, useEffect } from "react";
import { authAPI } from "../lib/api";

interface User {
  id: string;
  username: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check for persisted session
    const checkAuth = async () => {
      const token = localStorage.getItem("authToken");
      if (token) {
        try {
          const response = await authAPI.me();
          setUser(response.user);
        } catch (error) {
          // Token invalid, clear it
          localStorage.removeItem("authToken");
        }
      }
      setIsLoading(false);
    };

    checkAuth();
  }, []);

  const login = async (username: string, password: string) => {
    setIsLoading(true);
    try {
      const response = await authAPI.login(username, password);
      localStorage.setItem("authToken", response.token);
      setUser(response.user);
    } catch (error: any) {
      setIsLoading(false);
      throw new Error(error.message || "Login failed");
    }
    setIsLoading(false);
  };

  const register = async (username: string, password: string) => {
    setIsLoading(true);
    try {
      const response = await authAPI.register(username, password);
      localStorage.setItem("authToken", response.token);
      setUser(response.user);
    } catch (error: any) {
      setIsLoading(false);
      throw new Error(error.message || "Registration failed");
    }
    setIsLoading(false);
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("authToken");
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}
