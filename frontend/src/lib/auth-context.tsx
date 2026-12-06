"use client";

import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, refreshSession, registerSessionLostHandler, setAccessToken, type AuthResult } from "@/lib/api";
import type { User } from "@/types";

type Status = "loading" | "authed" | "anon";

interface AuthContext {
  user: User | null;
  status: Status;
  sessionExpired: boolean;
  /** True after the user chose to sign out, so the app does not remember where they were. */
  signedOut: boolean;
  login: (v: { email: string; password: string; rememberMe: boolean }) => Promise<void>;
  register: (v: { name: string; email: string; password: string; confirmPassword: string }) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (u: User) => void;
}

const Ctx = createContext<AuthContext | null>(null);

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth must be used inside AuthProvider");
  return c;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [sessionExpired, setSessionExpired] = useState(false);
  const [signedOut, setSignedOut] = useState(false);

  const apply = useCallback((r: AuthResult | null) => {
    setUser(r?.user ?? null);
    setStatus(r ? "authed" : "anon");
  }, []);

  // Restore the session from the refresh cookie when the app opens.
  useEffect(() => {
    let live = true;
    refreshSession().then((r) => live && apply(r));
    return () => {
      live = false;
    };
  }, [apply]);

  // If a refresh fails mid-session, send the user back to sign in with an explanation.
  useEffect(() => {
    registerSessionLostHandler(() => {
      setAccessToken(null);
      qc.clear();
      setUser(null);
      setStatus("anon");
      setSessionExpired(true);
    });
    return () => registerSessionLostHandler(null);
  }, [qc]);

  const value = useMemo<AuthContext>(
    () => ({
      user,
      status,
      sessionExpired,
      signedOut,
      setUser,
      login: async (v) => {
        const r = await api.public<AuthResult>("/auth/login", v);
        setAccessToken(r.accessToken);
        setSessionExpired(false);
        setSignedOut(false);
        qc.clear();
        apply(r);
      },
      register: async (v) => {
        const r = await api.public<AuthResult>("/auth/register", v);
        setAccessToken(r.accessToken);
        setSessionExpired(false);
        setSignedOut(false);
        qc.clear();
        apply(r);
      },
      logout: async () => {
        try {
          await api.public("/auth/logout", undefined, { cookie: true });
        } catch {
          /* the local session is cleared either way */
        }
        setAccessToken(null);
        qc.clear();
        setSessionExpired(false);
        setSignedOut(true);
        apply(null);
      },
    }),
    [user, status, sessionExpired, signedOut, apply, qc],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
