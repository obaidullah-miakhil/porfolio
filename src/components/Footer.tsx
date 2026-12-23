import React from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { profile } from '@/content/profile';

export function Footer() {
  const t = useTranslations('footer');
  const tNav = useTranslations('nav');
  const elsewhere = [
    ['GitHub', profile.githubUrl],
    ['LinkedIn', profile.linkedinUrl],
    ['Google Scholar', profile.scholarUrl],
    ['ResearchGate', profile.researchgateUrl],
    ['Hugging Face', profile.huggingfaceUrl],
    ['WhatsApp', profile.whatsappUrl],
  ].filter(([, url]) => url);

  return (
    <footer className="site-footer">
      <div className="footer-lead">
        <a className="contact-email" href={`mailto:${profile.emailPrimary}`} dir="ltr">
          {profile.emailPrimary}
        </a>
        <p className="meta-line" dir="auto">
          {t('line')}
        </p>
      </div>
      <nav aria-label={t('pages')}>
        <h2 dir="auto">{t('pages')}</h2>
        <ul>
          <li>
            <Link href="/research">{tNav('research')}</Link>
          </li>
          <li>
            <Link href="/projects">{tNav('projects')}</Link>
          </li>
          <li>
            <Link href="/cv">{tNav('cv')}</Link>
          </li>
        </ul>
      </nav>
      <nav aria-label={t('elsewhere')}>
        <h2 dir="auto">{t('elsewhere')}</h2>
        <ul className="footer-columns">
          {elsewhere.map(([label, url]) => (
            <li key={label}>
              <a href={url} target="_blank" rel="noopener noreferrer">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <p className="footer-legal">
        <span>© {new Date().getFullYear()} Obaidullah Miakhil</span>
        <span dir="auto">{t('alsoWrittenAs')}</span>
      </p>
    </footer>
  );
}
