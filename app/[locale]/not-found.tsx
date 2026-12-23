import React from 'react';
import { useTranslations } from 'next-intl';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { PageHero } from '@/components/page/PageParts';

export default function LocaleNotFound() {
  const t = useTranslations('notFound');

  return (
    <div className="page">
      <PageHero
        eyebrow="404"
        title={t('title')}
        lead={t('body')}
        actions={
          <Link href="/" className="btn-primary">
            {t('backHome')}
            <ArrowRight className="w-4 h-4 rtl-flip" aria-hidden="true" />
          </Link>
        }
        figure={{ gesture: 'remember', scene: 'intro' }}
      />
    </div>
  );
}
