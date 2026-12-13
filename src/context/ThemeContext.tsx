import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_GLOBAL_UI_CUSTOMIZATION,
  DEFAULT_USER_APPEARANCE,
  GlobalUiCustomization,
  SidebarMode,
  ThemeMode,
  UserAppearancePrefs,
} from "@/types/customization";
import { useAuth } from "@/context/AuthContext";
import {
  getContrastForegroundHsl,
  getFontFamilyStack,
  hexToHslTuple,
} from "@/utils/colorUtils";

export type { ThemeMode, SidebarMode };

const THEME_STORAGE_KEY = "clearsight_travel_crm_v1_theme";
const SIDEBAR_STORAGE_KEY = "clearsight_travel_crm_v1_sidebar_mode";
const USER_PREFS_PREFIX = "clearsight_travel_crm_v1_user_prefs_";
const GLOBAL_UI_KEY = "clearsight_travel_crm_v1_global_ui";

interface ThemeContextValue {
  /** Resolved appearance mode ("dark" | "light") for icon toggles & charts */
  theme: "dark" | "light";
  /** Configured mode including "system" */
  themeMode: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  sidebarMode: SidebarMode;
  setSidebarMode: (mode: SidebarMode) => void;
  toggleSidebarMode: () => void;
  userPrefs: UserAppearancePrefs;
  globalUi: GlobalUiCustomization;
  updateUserPrefs: (updates: Partial<UserAppearancePrefs>) => void;
  resetUserPrefs: () => void;
  updateGlobalUi: (updates: Partial<GlobalUiCustomization>) => void;
  resetGlobalUi: () => void;
  resetAllToDefault: (canResetGlobal: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function loadUserPrefs(userId: string | undefined): UserAppearancePrefs {
  const key = `${USER_PREFS_PREFIX}${userId || "guest"}`;
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      return { ...DEFAULT_USER_APPEARANCE, ...JSON.parse(raw) };
    }
    // Migrate legacy theme/sidebar keys if present on first load
    const legacyTheme = localStorage.getItem(THEME_STORAGE_KEY);
    const legacySidebar = localStorage.getItem(SIDEBAR_STORAGE_KEY);
    return {
      ...DEFAULT_USER_APPEARANCE,
      themeMode:
        legacyTheme === "light" || legacyTheme === "dark" || legacyTheme === "system"
          ? legacyTheme
          : DEFAULT_USER_APPEARANCE.themeMode,
      sidebarMode:
        legacySidebar === "compact" || legacySidebar === "expanded"
          ? legacySidebar
          : DEFAULT_USER_APPEARANCE.sidebarMode,
    };
  } catch {
    return DEFAULT_USER_APPEARANCE;
  }
}

function loadGlobalUi(): GlobalUiCustomization {
  try {
    const raw = localStorage.getItem(GLOBAL_UI_KEY);
    if (!raw) return DEFAULT_GLOBAL_UI_CUSTOMIZATION;
    const parsed = JSON.parse(raw) as Partial<GlobalUiCustomization>;
    return {
      ...DEFAULT_GLOBAL_UI_CUSTOMIZATION,
      ...parsed,
      labels: {
        ...DEFAULT_GLOBAL_UI_CUSTOMIZATION.labels,
        ...(parsed.labels || {}),
      },
      elements: {
        ...DEFAULT_GLOBAL_UI_CUSTOMIZATION.elements,
        ...(parsed.elements || {}),
      },
      dashboardWidgets: {
        ...DEFAULT_GLOBAL_UI_CUSTOMIZATION.dashboardWidgets,
        ...(parsed.dashboardWidgets || {}),
      },
      enabledModules: {
        ...DEFAULT_GLOBAL_UI_CUSTOMIZATION.enabledModules,
        ...(parsed.enabledModules || {}),
      },
    };
  } catch {
    return DEFAULT_GLOBAL_UI_CUSTOMIZATION;
  }
}

function setOrRemoveCssVar(root: HTMLElement, prop: string, val: string | null) {
  if (val) {
    root.style.setProperty(prop, val);
  } else {
    root.style.removeProperty(prop);
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;

  const [userPrefs, setUserPrefs] = useState<UserAppearancePrefs>(() => loadUserPrefs(userId));
  const [globalUi, setGlobalUi] = useState<GlobalUiCustomization>(loadGlobalUi);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === "undefined" || !window.matchMedia) return true;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  // Reload per-user preferences when switching user account
  useEffect(() => {
    setUserPrefs(loadUserPrefs(userId));
  }, [userId]);

  // Listen to OS system theme changes
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, []);

  const resolvedTheme: "dark" | "light" = useMemo(() => {
    if (userPrefs.themeMode === "system") {
      return systemPrefersDark ? "dark" : "light";
    }
    return userPrefs.themeMode;
  }, [userPrefs.themeMode, systemPrefersDark]);

  // Persist userPrefs & apply CSS variables/attributes to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    root.style.colorScheme = resolvedTheme;

    // Color overrides
    const primaryHsl = userPrefs.primaryColor ? hexToHslTuple(userPrefs.primaryColor) : null;
    if (primaryHsl) {
      root.style.setProperty("--primary", primaryHsl);
      root.style.setProperty("--ring", primaryHsl);
      root.style.setProperty("--sidebar-primary", primaryHsl);
      root.style.setProperty("--primary-foreground", getContrastForegroundHsl(userPrefs.primaryColor));
    } else {
      ["--primary", "--ring", "--sidebar-primary", "--primary-foreground"].forEach((p) =>
        root.style.removeProperty(p),
      );
    }

    const secondaryHsl = userPrefs.secondaryColor ? hexToHslTuple(userPrefs.secondaryColor) : null;
    if (secondaryHsl) {
      root.style.setProperty("--secondary", secondaryHsl);
      root.style.setProperty(
        "--secondary-foreground",
        getContrastForegroundHsl(userPrefs.secondaryColor),
      );
    } else {
      root.style.removeProperty("--secondary");
      root.style.removeProperty("--secondary-foreground");
    }

    const accentHsl = userPrefs.accentColor ? hexToHslTuple(userPrefs.accentColor) : null;
    if (accentHsl) {
      root.style.setProperty("--accent", accentHsl);
      root.style.setProperty("--accent-foreground", getContrastForegroundHsl(userPrefs.accentColor));
      root.style.setProperty("--sidebar-accent", accentHsl);
      root.style.setProperty(
        "--sidebar-accent-foreground",
        getContrastForegroundHsl(userPrefs.accentColor),
      );
    } else {
      [
        "--accent",
        "--accent-foreground",
        "--sidebar-accent",
        "--sidebar-accent-foreground",
      ].forEach((p) => root.style.removeProperty(p));
    }

    setOrRemoveCssVar(root, "--btn-bg", userPrefs.buttonColor || null);
    setOrRemoveCssVar(root, "--btn-hover-bg", userPrefs.buttonHoverColor || null);
    setOrRemoveCssVar(
      root,
      "--btn-fg",
      userPrefs.buttonTextColor ||
        (userPrefs.buttonColor ? `hsl(${getContrastForegroundHsl(userPrefs.buttonColor)})` : null),
    );

    const sidebarBgHsl = userPrefs.sidebarBgColor ? hexToHslTuple(userPrefs.sidebarBgColor) : null;
    if (sidebarBgHsl) {
      root.style.setProperty("--sidebar", sidebarBgHsl);
      root.style.setProperty("--sidebar-background", sidebarBgHsl);
    } else {
      root.style.removeProperty("--sidebar");
      root.style.removeProperty("--sidebar-background");
    }

    const sidebarFgHsl = userPrefs.sidebarTextColor
      ? hexToHslTuple(userPrefs.sidebarTextColor)
      : null;
    setOrRemoveCssVar(root, "--sidebar-foreground", sidebarFgHsl);

    setOrRemoveCssVar(root, "--header-bg", userPrefs.headerBgColor || null);
    setOrRemoveCssVar(root, "--header-fg", userPrefs.headerTextColor || null);

    // Font family & base scale
    root.style.setProperty("--font-sans", getFontFamilyStack(userPrefs.fontFamily));
    const px = userPrefs.fontSize === "sm" ? "14px" : userPrefs.fontSize === "lg" ? "16px" : "15px";
    root.style.fontSize = userPrefs.fontSize === "md" ? "" : px;

    // Border radius
    if (userPrefs.borderRadius !== DEFAULT_USER_APPEARANCE.borderRadius) {
      root.style.setProperty("--radius", `${userPrefs.borderRadius / 16}rem`);
    } else {
      root.style.removeProperty("--radius");
    }

    // Attributes for density, button style, heading scale
    root.setAttribute("data-density", userPrefs.density);
    root.setAttribute("data-button-style", userPrefs.buttonStyle);
    root.setAttribute("data-heading-scale", userPrefs.headingScale);

    try {
      localStorage.setItem(THEME_STORAGE_KEY, userPrefs.themeMode);
      localStorage.setItem(SIDEBAR_STORAGE_KEY, userPrefs.sidebarMode);
      localStorage.setItem(`${USER_PREFS_PREFIX}${userId || "guest"}`, JSON.stringify(userPrefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [userPrefs, resolvedTheme, userId]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-hide-help", globalUi.elements.showHelpText ? "false" : "true");
    try {
      localStorage.setItem(GLOBAL_UI_KEY, JSON.stringify(globalUi));
    } catch {
      // Ignore storage quota errors
    }
  }, [globalUi]);

  const setTheme = (next: ThemeMode) =>
    setUserPrefs((prev) => ({ ...prev, themeMode: next }));

  const toggleTheme = () =>
    setUserPrefs((prev) => ({
      ...prev,
      themeMode: resolvedTheme === "dark" ? "light" : "dark",
    }));

  const setSidebarMode = (next: SidebarMode) =>
    setUserPrefs((prev) => ({ ...prev, sidebarMode: next }));

  const toggleSidebarMode = () =>
    setUserPrefs((prev) => ({
      ...prev,
      sidebarMode: prev.sidebarMode === "expanded" ? "compact" : "expanded",
    }));

  const updateUserPrefs = (updates: Partial<UserAppearancePrefs>) => {
    setUserPrefs((prev) => ({ ...prev, ...updates }));
  };

  const resetUserPrefs = () => {
    setUserPrefs(DEFAULT_USER_APPEARANCE);
  };

  const updateGlobalUi = (updates: Partial<GlobalUiCustomization>) => {
    setGlobalUi((prev) => ({
      ...prev,
      ...updates,
      labels: updates.labels ? { ...prev.labels, ...updates.labels } : prev.labels,
      elements: updates.elements ? { ...prev.elements, ...updates.elements } : prev.elements,
      dashboardWidgets: updates.dashboardWidgets
        ? { ...prev.dashboardWidgets, ...updates.dashboardWidgets }
        : prev.dashboardWidgets,
      enabledModules: updates.enabledModules
        ? { ...prev.enabledModules, ...updates.enabledModules }
        : prev.enabledModules,
    }));
  };

  const resetGlobalUi = () => {
    setGlobalUi(DEFAULT_GLOBAL_UI_CUSTOMIZATION);
  };

  const resetAllToDefault = (canResetGlobal: boolean) => {
    setUserPrefs(DEFAULT_USER_APPEARANCE);
    if (canResetGlobal) {
      setGlobalUi(DEFAULT_GLOBAL_UI_CUSTOMIZATION);
    }
  };

  return (
    <ThemeContext.Provider
      value={{
        theme: resolvedTheme,
        themeMode: userPrefs.themeMode,
        setTheme,
        toggleTheme,
        sidebarMode: userPrefs.sidebarMode,
        setSidebarMode,
        toggleSidebarMode,
        userPrefs,
        globalUi,
        updateUserPrefs,
        resetUserPrefs,
        updateGlobalUi,
        resetGlobalUi,
        resetAllToDefault,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}
