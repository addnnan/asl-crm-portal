import React, { createContext, useContext, useState } from "react";
import { User, UserRole } from "@/types/crm";
import { INITIAL_TEAM_MEMBERS } from "@/data/mockUsers";
import { loadFromStorage, removeFromStorage, saveToStorage, STORAGE_KEYS } from "@/utils/storage";

export type Permission =
  | "manage_team"
  | "manage_settings_system"
  | "manage_campaigns"
  | "bulk_delete_leads"
  | "assign_leads"
  | "export_reports";

const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  Admin: [
    "manage_team",
    "manage_settings_system",
    "manage_campaigns",
    "bulk_delete_leads",
    "assign_leads",
    "export_reports",
  ],
  "Sales Manager": [
    "manage_campaigns",
    "assign_leads",
    "export_reports",
  ],
  "Sales Executive": [],
};

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  rememberedEmail: string;
  login: (
    email: string,
    password: string,
    rememberMe: boolean,
  ) => { success: boolean; error?: string; user?: User };
  switchRoleDemo: (role: UserRole) => void;
  logout: () => void;
  updateCurrentUser: (updates: Partial<User>) => void;
  hasPermission: (permission: Permission) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() =>
    loadFromStorage<User | null>(STORAGE_KEYS.AUTH_USER, null),
  );
  const [rememberedEmail, setRememberedEmail] = useState<string>(() =>
    loadFromStorage<string>(STORAGE_KEYS.REMEMBER_EMAIL, "admin@clearsightcrm.com"),
  );

  const login = (email: string, password: string, rememberMe: boolean) => {
    const team = loadFromStorage<User[]>(STORAGE_KEYS.TEAM, INITIAL_TEAM_MEMBERS);
    const normalizedEmail = email.trim().toLowerCase();
    const matched = team.find(
      (u) => u.email.toLowerCase() === normalizedEmail && (u.password || "Exec@123") === password,
    );

    if (!matched) {
      return {
        success: false,
        error: "Invalid email or password. Try one of the demo credentials below.",
      };
    }

    if (!matched.active) {
      return {
        success: false,
        error: "This account is currently inactive. Contact an Admin to reactivate it.",
      };
    }

    const safeUser: User = { ...matched };
    delete safeUser.password;

    setUser(safeUser);
    saveToStorage(STORAGE_KEYS.AUTH_USER, safeUser);

    if (rememberMe) {
      setRememberedEmail(matched.email);
      saveToStorage(STORAGE_KEYS.REMEMBER_EMAIL, matched.email);
    } else {
      setRememberedEmail("");
      removeFromStorage(STORAGE_KEYS.REMEMBER_EMAIL);
    }

    return { success: true, user: safeUser };
  };

  const switchRoleDemo = (role: UserRole) => {
    const team = loadFromStorage<User[]>(STORAGE_KEYS.TEAM, INITIAL_TEAM_MEMBERS);
    const matched = team.find((u) => u.role === role && u.active);
    if (!matched) return;
    const safeUser: User = { ...matched };
    delete safeUser.password;
    setUser(safeUser);
    saveToStorage(STORAGE_KEYS.AUTH_USER, safeUser);
  };

  const logout = () => {
    setUser(null);
    removeFromStorage(STORAGE_KEYS.AUTH_USER);
  };

  const updateCurrentUser = (updates: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...updates };
      saveToStorage(STORAGE_KEYS.AUTH_USER, next);
      return next;
    });
  };

  const hasPermission = (permission: Permission) => {
    if (!user) return false;
    return ROLE_PERMISSIONS[user.role].includes(permission);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        rememberedEmail,
        login,
        switchRoleDemo,
        logout,
        updateCurrentUser,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
