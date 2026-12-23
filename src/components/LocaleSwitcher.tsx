'use client';

import React, { useTransition } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronDown } from 'lucide-react';
import { locales, localeLabels, usePathname, useRouter, type Locale } from '@/i18n/routing';

/** A native select laid over its own label, so it's only as wide as the word it shows. */
export function LocaleSwitcher() {
  const locale = useLocale() as Locale;
  const t = useTranslations('nav');
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  return (
    <div className="locale-switcher" data-pending={isPending || undefined}>
      <span aria-hidden="true">
        {localeLabels[locale]}
        <ChevronDown className="w-3.5 h-3.5" />
      </span>
      <select
        aria-label={t('language')}
        value={locale}
        disabled={isPending}
        onChange={(e) => {
          const next = e.target.value as Locale;
          startTransition(() => router.replace(pathname, { locale: next }));
        }}
      >
        {locales.map((loc) => (
          <option key={loc} value={loc} lang={loc}>
            {localeLabels[loc]}
          </option>
        ))}
      </select>
    </div>
  );
}
