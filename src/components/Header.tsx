'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/routing';
import { LocaleSwitcher } from './LocaleSwitcher';

export function Header() {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // While the sheet is open the page behind it holds still
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    const wide = window.matchMedia('(min-width: 768px)');
    const onWide = () => wide.matches && setOpen(false);
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
      wide.removeEventListener('change', onWide);
    };
  }, [open]);

  const links = [
    { href: '/research', label: t('research') },
    { href: '/projects', label: t('projects') },
    { href: '/cv', label: t('cv') },
    { href: '/#contact', label: t('contact') },
  ].map((item) => (
    <Link
      key={item.href}
      href={item.href}
      aria-current={pathname === item.href ? 'page' : undefined}
      onClick={() => setOpen(false)}
      className="nav-link"
    >
      {item.label}
    </Link>
  ));

  return (
    <header className="site-header" data-open={open || undefined}>
      <div className="site-header-bar">
        <Link href="/" className="wordmark">
          <bdi dir="ltr">
            Obaidullah Miakhil<span>.</span>
          </bdi>
        </Link>
        <nav aria-label={t('primary')} className="site-nav">
          {links}
        </nav>
        <LocaleSwitcher />
        <button
          ref={toggleRef}
          type="button"
          className="menu-toggle"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-nav"
        >
          {open ? t('closeMenu') : t('menu')}
        </button>
      </div>
      <nav id="mobile-nav" aria-label={t('menu')} className="mobile-nav" hidden={!open}>
        {links}
      </nav>
    </header>
  );
}
