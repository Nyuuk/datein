import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, ApiError } from "./api";
import type { ApiUser } from "./api";

interface AuthContextValue {
  user: ApiUser | null;
  isLoading: boolean;
  registeredAllow: boolean;
  refreshAuth: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [registeredAllow, setRegisteredAllow] = useState(false);

  const load = useCallback(async () => {
    try {
      const [meRes, configRes] = await Promise.all([
        api.getMe().catch((e: unknown) => {
          if (e instanceof ApiError && e.status === 401) return null;
          throw e;
        }),
        api.getConfig().catch(() => ({ registeredAllow: false })),
      ]);
      setUser(meRes?.user ?? null);
      setRegisteredAllow(configRes.registeredAllow);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const refreshAuth = useCallback(async () => {
    setIsLoading(true);
    await load();
  }, [load]);

  const logout = useCallback(async () => {
    await api.logout().catch(() => {});
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, registeredAllow, refreshAuth, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
