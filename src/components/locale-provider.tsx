"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  useTransition,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  DEFAULT_LANGUAGE,
  persistLanguage,
  readStoredLanguage,
  toHtmlLang,
  type Language,
} from "@/lib/i18n";

interface LocaleContextValue {
  lang: Language;
  setLang: (next: Language) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function subscribe(callback: () => void) {
  window.addEventListener("turboism:language", callback);
  window.addEventListener("storage", callback);
  window.addEventListener("pageshow", callback);
  return () => {
    window.removeEventListener("turboism:language", callback);
    window.removeEventListener("storage", callback);
    window.removeEventListener("pageshow", callback);
  };
}

export function LocaleProvider({
  initialLocale = DEFAULT_LANGUAGE,
  children,
}: {
  initialLocale?: Language;
  children: ReactNode;
}) {
  const router = useRouter();
  const [isRefreshing, startTransition] = useTransition();
  const getSnapshot = useCallback(() => readStoredLanguage() ?? initialLocale, [initialLocale]);
  const getServerSnapshot = useCallback(() => initialLocale, [initialLocale]);
  const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    if (!isRefreshing) {
      document.documentElement.lang = toHtmlLang(lang);
    }
  }, [isRefreshing, lang]);

  const setLang = useCallback(
    (next: Language) => {
      const previous = readStoredLanguage() ?? initialLocale;
      persistLanguage(next);
      if (next !== previous) {
        startTransition(() => {
          router.refresh();
        });
      }
    },
    [initialLocale, router, startTransition],
  );

  const value = useMemo(() => ({ lang, setLang }), [lang, setLang]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error("useLocale must be used within a LocaleProvider");
  }
  return context;
}
