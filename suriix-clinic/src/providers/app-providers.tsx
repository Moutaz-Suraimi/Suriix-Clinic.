"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { getDictionary, type Dictionary, type Locale } from "@/lib/i18n";

export type Theme = "dark" | "light";

interface AppContextValue {
  theme: Theme;
  locale: Locale;
  dir: "rtl" | "ltr";
  dict: Dictionary;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  toggleLocale: () => void;
  setLocale: (locale: Locale) => void;
  globalSearch: string;
  setGlobalSearch: (value: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const THEME_STORAGE_KEY = "suriix-clinic-theme";
const LOCALE_STORAGE_KEY = "suriix-clinic-locale";
const STORAGE_CHANGE_EVENT = "suriix-storage-change";

function subscribeToStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_CHANGE_EVENT, callback);
  };
}

function notifyStorageChange() {
  window.dispatchEvent(new Event(STORAGE_CHANGE_EVENT));
}

function getThemeSnapshot(): Theme {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // Ignore storage access errors
  }
  return "dark";
}

function getLocaleSnapshot(): Locale {
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === "ar" || saved === "en") return saved;
  } catch {
    // Ignore storage access errors
  }
  return "ar";
}

export function AppProviders({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore<Theme>(
    subscribeToStorage,
    getThemeSnapshot,
    () => "dark"
  );
  const locale = useSyncExternalStore<Locale>(
    subscribeToStorage,
    getLocaleSnapshot,
    () => "ar"
  );
  const [globalSearch, setGlobalSearch] = useState("");

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("lang", locale);
    root.setAttribute("dir", locale === "ar" ? "rtl" : "ltr");
  }, [locale]);

  const setTheme = useCallback((next: Theme) => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
    notifyStorageChange();
  }, []);

  const toggleTheme = useCallback(() => {
    const current = getThemeSnapshot();
    setTheme(current === "dark" ? "light" : "dark");
  }, [setTheme]);

  const setLocale = useCallback((next: Locale) => {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
    notifyStorageChange();
  }, []);

  const toggleLocale = useCallback(() => {
    const current = getLocaleSnapshot();
    setLocale(current === "ar" ? "en" : "ar");
  }, [setLocale]);

  const value = useMemo<AppContextValue>(
    () => ({
      theme,
      locale,
      dir: locale === "ar" ? "rtl" : "ltr",
      dict: getDictionary(locale),
      toggleTheme,
      setTheme,
      toggleLocale,
      setLocale,
      globalSearch,
      setGlobalSearch,
    }),
    [theme, locale, toggleTheme, setTheme, toggleLocale, setLocale, globalSearch]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProviders.");
  }
  return ctx;
}
