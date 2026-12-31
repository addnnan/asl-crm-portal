import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { User, UserRole } from "@/types/crm";
import { ApiUser, loginRequest, logoutRequest, restoreSession, setAccessToken, setSessionUserHandler } from "@/api/client";
import { loadFromStorage, removeFromStorage, saveToStorage, STORAGE_KEYS } from "@/utils/storage";

export type Permission =
  | "manage_team"
  | "manage_settings_system"
  | "manage_campaigns"
  | "bulk_delete_leads"
  | "assign_leads"
  | "export_reports"
  | "manage_operations"
  | "manage_vouchers"
  | "manage_sales";

const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  Admin: [
    "manage_team",
    "manage_settings_system",
    "manage_campaigns",
    "bulk_delete_leads",
    "assign_leads",
    "export_reports",
    "manage_operations",
    "manage_vouchers",
    "manage_sales",
  ],
  "Sales Manager": [
    "manage_campaigns",
    "assign_leads",
    "export_reports",
    "manage_operations",
    "manage_vouchers",
    "manage_sales",
  ],
  "Sales Executive": ["manage_sales"],
  Operations: ["manage_operations", "manage_vouchers"],
};

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  initializationError: string;
  rememberedEmail: string;
  login: (
    email: string,
    password: string,
    rememberMe: boolean,
  ) => Promise<{ success: boolean; error?: string; user?: User }>;
  logout: () => Promise<void>;
  updateCurrentUser: (updates: Partial<User>) => void;
  hasPermission: (permission: Permission) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapApiUser(user: ApiUser): User {
  return {
    ...user,
    monthlyTarget: Number(user.monthlyTarget),
  };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "The request could not be completed.";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [initializationError, setInitializationError] = useState("");
  const [rememberedEmail, setRememberedEmail] = useState<string>(() =>
    loadFromStorage<string>(STORAGE_KEYS.REMEMBER_EMAIL, ""),
  );

  useEffect(() => {
    setSessionUserHandler((nextUser) => {
      if (!nextUser) {
        setUser(null);
        return;
      }
      const mapped = mapApiUser(nextUser);
      setUser((prev) => {
        if (
          prev &&
          prev.id === mapped.id &&
          prev.role === mapped.role &&
          prev.name === mapped.name &&
          prev.email === mapped.email &&
          prev.phone === mapped.phone &&
          prev.department === mapped.department &&
          prev.officeId === mapped.officeId &&
          prev.active === mapped.active &&
          prev.monthlyTarget === mapped.monthlyTarget
        ) {
          return prev;
        }
        return mapped;
      });
    });
    restoreSession()
      .then((session) => setUser(session ? mapApiUser(session.user) : null))
      .catch((error: unknown) =>
        setInitializationError(error instanceof Error ? error.message : "Unable to restore session."),
      )
      .finally(() => setIsInitializing(false));
    return () => setSessionUserHandler(() => undefined);
  }, []);

  const login = async (email: string, password: string, rememberMe: boolean) => {
    try {
      const session = await loginRequest(email, password);
      const safeUser = mapApiUser(session.user);
      setUser(safeUser);
      if (rememberMe) {
        setRememberedEmail(email.trim());
        saveToStorage(STORAGE_KEYS.REMEMBER_EMAIL, email.trim());
      } else {
        setRememberedEmail("");
        removeFromStorage(STORAGE_KEYS.REMEMBER_EMAIL);
      }
      return { success: true, user: safeUser };
    } catch (error) {
      return { success: false, error: errorMessage(error) };
    }
  };

  const logout = async () => {
    try {
      await logoutRequest();
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  };

  const updateCurrentUser = (updates: Partial<User>) => {
    setUser((previous) => previous ? { ...previous, ...updates } : previous);
  };

  const hasPermission = (permission: Permission) =>
    user ? ROLE_PERMISSIONS[user.role].includes(permission) : false;

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isInitializing,
      initializationError,
      rememberedEmail,
      login,
      logout,
      updateCurrentUser,
      hasPermission,
    }),
    [user, isInitializing, initializationError, rememberedEmail],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
