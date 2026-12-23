import { cookies, headers } from 'next/headers';
import { LANGUAGE_COOKIE, resolveLocale, type Language } from '@/lib/i18n';

export async function resolveRequestLocale(): Promise<Language> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const stored = cookieStore.get(LANGUAGE_COOKIE)?.value;
  const acceptLanguage = headerStore.get('accept-language');
  return resolveLocale(stored, acceptLanguage);
}
