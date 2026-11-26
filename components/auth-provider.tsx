"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  apiFetch,
  errorMessage,
  isSetupError,
} from "@/lib/client-api";
import type { PublicUser, UserStatus } from "@/lib/types";

type AuthResponse = {
  user: PublicUser | null;
  backendAvailable?: boolean;
};

type LoginInput = {
  identifier: string;
  password: string;
};

type SetPasswordInput = {
  username: string;
  password: string;
};

export type LoginResult =
  | { status: "signed_in"; user: PublicUser }
  | { status: "needs_password"; username: string };

type AuthContextValue = {
  user: PublicUser | null;
  loading: boolean;
  /** False when MongoDB or AUTH_SECRET is missing. */
  backendAvailable: boolean;
  setupIssue: string | null;
  login: (input: LoginInput) => Promise<LoginResult>;
  setPassword: (input: SetPasswordInput) => Promise<PublicUser>;
  updateProfile: (input: {
    name: string;
    phone: string;
    status: UserStatus;
  }) => Promise<PublicUser>;
  changePassword: (input: {
    currentPassword: string;
    newPassword: string;
  }) => Promise<PublicUser>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function setupMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "The backend is not configured yet.";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [backendAvailable, setBackendAvailable] = useState(true);
  const [setupIssue, setSetupIssue] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    apiFetch<AuthResponse>("/api/auth/me")
      .then((data) => {
        if (cancelled) {
          return;
        }
        setUser(data.user);
        setBackendAvailable(true);
        setSetupIssue(null);
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        if (isSetupError(error)) {
          setUser(null);
          setBackendAvailable(false);
          setSetupIssue(setupMessage(error));
        } else {
          setSetupIssue(errorMessage(error));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(
    async (input: LoginInput): Promise<LoginResult> => {
      const data = await apiFetch<
        AuthResponse & { needsPasswordSetup?: boolean; username?: string }
      >("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          identifier: input.identifier,
          password: input.password,
        }),
      });

      if (data.needsPasswordSetup) {
        return {
          status: "needs_password",
          username: data.username ?? input.identifier,
        };
      }

      if (!data.user) {
        throw new Error("Sign in succeeded, but no account was returned.");
      }

      setUser(data.user);
      setBackendAvailable(true);
      setSetupIssue(null);
      return { status: "signed_in", user: data.user };
    },
    [],
  );

  const setPassword = useCallback(async (input: SetPasswordInput) => {
    const data = await apiFetch<AuthResponse>("/api/auth/set-password", {
      method: "POST",
      body: JSON.stringify({
        identifier: input.username,
        password: input.password,
      }),
    });

    if (!data.user) {
      throw new Error("Password saved, but no account was returned.");
    }

    setUser(data.user);
    setBackendAvailable(true);
    setSetupIssue(null);
    return data.user;
  }, []);

  const updateProfile = useCallback(
    async (input: { name: string; phone: string; status: UserStatus }) => {
      const data = await apiFetch<AuthResponse>("/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify(input),
      });

      if (!data.user) {
        throw new Error("Profile saved, but no account was returned.");
      }

      setUser(data.user);
      setBackendAvailable(true);
      setSetupIssue(null);
      return data.user;
    },
    [],
  );

  const changePassword = useCallback(
    async (input: { currentPassword: string; newPassword: string }) => {
      const data = await apiFetch<AuthResponse>("/api/auth/change-password", {
        method: "POST",
        body: JSON.stringify({
          currentPassword: input.currentPassword,
          newPassword: input.newPassword,
        }),
      });

      if (!data.user) {
        throw new Error("Password changed, but no account was returned.");
      }

      setUser(data.user);
      setBackendAvailable(true);
      setSetupIssue(null);
      return data.user;
    },
    [],
  );

  const logout = useCallback(async () => {
    await apiFetch<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      backendAvailable,
      setupIssue,
      login,
      setPassword,
      updateProfile,
      changePassword,
      logout,
    }),
    [
      user,
      loading,
      backendAvailable,
      setupIssue,
      login,
      setPassword,
      updateProfile,
      changePassword,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
