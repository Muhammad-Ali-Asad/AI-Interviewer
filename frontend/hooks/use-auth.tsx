"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { authApi } from "@/services/api";
import { getToken } from "@/lib/api";
import type { User } from "@/types";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  setUser: (user: User | null) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    const token = getToken();
    if (!token) {
      if (mountedRef.current) setLoading(false);
      return;
    }
    authApi
      .me()
      .then((u) => { if (mountedRef.current) setUser(u); })
      .catch(() => {
        authApi.logout();
        if (mountedRef.current) setUser(null);
      })
      .finally(() => { if (mountedRef.current) setLoading(false); });

    return () => { mountedRef.current = false; };
  }, []);

  const logout = useCallback(() => {
    authApi.logout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, setUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
