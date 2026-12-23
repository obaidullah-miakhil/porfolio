import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing, isRtlLocale } from '@/i18n/routing';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { profile } from '@/content/profile';
import { getSiteUrl, SEO_KEYWORDS } from '@/lib/seo';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';
import '@/styles/globals.css';

const vazirmatn = localFont({
  // Arabic script only; Latin letters come from Bricolage Grotesque on every page
  src: '../../src/fonts/Vazirmatn-Arabic.woff2',
  variable: '--font-vazirmatn',
  weight: '100 900',
  display: 'swap',
  // Only right-to-left pages need it
  preload: false,
});

const bricolage = localFont({
  src: '../../node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-opsz-normal.woff2',
  variable: '--font-bricolage',
  weight: '200 800',
  display: 'swap',
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const tMeta = await getTranslations({ locale, namespace: 'meta' });
  const siteUrl = getSiteUrl();

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: tMeta('homeTitle'),
      template: `%s · ${profile.name}`,
    },
    description: tMeta('homeDescription'),
    applicationName: profile.name,
    authors: [{ name: profile.name, url: siteUrl }],
    creator: profile.name,
    publisher: profile.name,
    keywords: SEO_KEYWORDS,
    verification: {
      google: profile.gscToken || undefined,
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as (typeof routing.locales)[number])) {
    notFound();
  }

  setRequestLocale(locale);
  // The browser only needs the texts of interactive parts
  const { nav, students } = await getMessages();
  const tNav = await getTranslations({ locale, namespace: 'nav' });
  const dir = isRtlLocale(locale) ? 'rtl' : 'ltr';

  return (
    <html
      lang={locale}
      dir={dir}
      className={`${vazirmatn.variable} ${bricolage.variable}`}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>
        <NextIntlClientProvider messages={{ nav, students }} locale={locale}>
          {/* Soft shapes behind the glass; the home story drifts them as you walk */}
          <div className="ambient" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <a href="#main-content" className="skip-to-content">
            {tNav('skipToContent')}
          </a>
          <Header />
          <main id="main-content" tabIndex={-1}>
            {children}
          </main>
          <Footer />
          <Analytics />
          <SpeedInsights />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
