import type { Metadata } from 'next';
import React from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Download } from 'lucide-react';
import { profile } from '@/content/profile';
import { PrintCvButton } from '@/components/PrintCvButton';
import { buildPageMetadata } from '@/lib/seo';
import { PageHero, PageSection } from '@/components/page/PageParts';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return buildPageMetadata({
    locale,
    pathname: '/cv',
    title: t('cvTitle'),
    description: t('cvDescription'),
  });
}

function TimelineItem({
  dates,
  title,
  place,
  children,
}: {
  dates: string;
  title: string;
  place: string;
  children?: React.ReactNode;
}) {
  return (
    <li>
      <span className="section-index">
        <bdi>{dates}</bdi>
      </span>
      <div>
        <h3 className="row-title">
          <bdi>{title}</bdi>
        </h3>
        <p className="meta-line">
          <bdi>{place}</bdi>
        </p>
        {children}
      </div>
    </li>
  );
}

export default async function CvPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: 'cvPage' });
  const tCta = await getTranslations({ locale, namespace: 'cta' });
  const tStatus = await getTranslations({ locale, namespace: 'status' });
  const tLanguages = await getTranslations({ locale, namespace: 'languages' });

  return (
    <div className="page">
      <PageHero
        eyebrow={t('eyebrow')}
        title={t('heroTitle')}
        lead={t('subtitle')}
        actions={
          <>
            <a className="btn-primary no-print" href={profile.academicCvPath} download>
              <Download className="w-4 h-4" aria-hidden="true" />
              {tCta('academicCv')}
            </a>
            <a className="btn-quiet no-print" href={profile.resumePath} download>
              <Download className="w-4 h-4" aria-hidden="true" />
              {tCta('resume')}
            </a>
            <PrintCvButton label={t('printCv')} />
          </>
        }
        figure={{ gesture: 'greet', scene: 'intro' }}
      />

      <address className="panel contact-strip">
        <a className="text-link" href={`mailto:${profile.emailPrimary}`} dir="ltr">
          {profile.emailPrimary}
        </a>
        <a className="text-link" href={`mailto:${profile.emailAcademic}`} dir="ltr">
          {profile.emailAcademic}
        </a>
        <a className="text-link" href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer">
          LinkedIn
        </a>
        <span className="meta-line">
          <bdi>{profile.location}</bdi>
        </span>
      </address>

      <PageSection id="education" index={1} title={t('education')}>
        <ol className="panel timeline">
          {profile.education.map((edu) => (
            <TimelineItem
              key={edu.id}
              dates={edu.dates}
              title={edu.degree}
              place={`${edu.institution} · ${edu.location}`}
            >
              {edu.gpa ? (
                <p className="body-text">
                  <bdi>
                    {edu.gpa}
                    {edu.credits ? ` · ${edu.credits}` : ''}
                  </bdi>
                </p>
              ) : null}
              {edu.thesis ? (
                <p className="body-text">
                  <strong>{t('thesisLabel')} </strong>
                  <bdi>{edu.thesis}</bdi>
                </p>
              ) : null}
              {edu.coursework ? (
                <p className="meta-line">
                  <strong>{t('courseworkLabel')} </strong>
                  <bdi>{edu.coursework}</bdi>
                </p>
              ) : null}
              {edu.notes ? (
                <p className="meta-line">
                  <bdi>{edu.notes}</bdi>
                </p>
              ) : null}
            </TimelineItem>
          ))}
        </ol>
      </PageSection>

      <PageSection id="experience" index={2} title={t('experience')}>
        <ol className="panel timeline">
          {profile.experience.map((exp) => (
            <TimelineItem
              key={exp.id}
              dates={exp.dates}
              title={exp.role}
              place={`${exp.organisation} · ${exp.location}`}
            >
              {exp.points.length === 1 ? (
                <p className="body-text">
                  <bdi>{exp.points[0]}</bdi>
                </p>
              ) : (
                <ul className="bullet-list">
                  {exp.points.map((point) => (
                    <li key={point}>
                      <bdi>{point}</bdi>
                    </li>
                  ))}
                </ul>
              )}
            </TimelineItem>
          ))}
        </ol>
      </PageSection>

      <PageSection id="publications" index={3} title={t('publications')}>
        <ol className="panel row-list">
          {profile.publications.map((pub) => (
            <li key={pub.id}>
              <h3 className="row-title">
                {pub.doi ? (
                  <a href={`https://doi.org/${pub.doi}`} target="_blank" rel="noopener noreferrer" className="card-link">
                    <bdi>{pub.title}</bdi>
                  </a>
                ) : (
                  <bdi>{pub.title}</bdi>
                )}
              </h3>
              <p className="meta-line">
                <span className={pub.status === 'published' ? 'pill pill-accent' : 'pill'}>{tStatus(pub.status)}</span>{' '}
                <bdi>
                  {pub.authors.join(', ')} · {pub.status === 'published' ? `${pub.venue} ${pub.volume}, ` : ''}
                  {pub.year}
                </bdi>
              </p>
            </li>
          ))}
        </ol>
      </PageSection>

      <PageSection id="skills" index={4} title={t('skills')}>
        <div className="card-grid">
          {profile.skills.map((group) => (
            <div key={group.categoryKey} className="panel">
              <h3 className="row-title">
                <bdi>{group.categoryLabel}</bdi>
              </h3>
              <div className="pill-row">
                {group.items.map((item) => (
                  <span key={item} className="pill">
                    <bdi>{item}</bdi>
                  </span>
                ))}
              </div>
            </div>
          ))}
          <div className="panel">
            <h3 className="row-title" dir="auto">
              {t('languagesHeading')}
            </h3>
            <div className="pill-row">
              {profile.languages.map(({ code, level }) => (
                <span key={code} className="pill">
                  <bdi>
                    {tLanguages(code)} · {level === 'native' ? tLanguages('native') : level}
                  </bdi>
                </span>
              ))}
            </div>
          </div>
        </div>
      </PageSection>

      <PageSection id="recognition" index={5} title={t('recognitionHeading')}>
        <div className="card-grid">
          <div className="panel">
            <h3 className="row-title" dir="auto">
              {t('awards')}
            </h3>
            <ul className="row-list">
              {profile.awards.map((award) => (
                <li key={award.title}>
                  <p className="body-text">
                    <bdi>{award.title}</bdi>
                  </p>
                  <p className="meta-line">
                    <bdi>
                      {award.organisation} · {award.year}. {award.description}
                    </bdi>
                  </p>
                </li>
              ))}
            </ul>
            <h3 className="row-title mt-8" dir="auto">
              {t('talks')}
            </h3>
            <ul className="row-list">
              {profile.talksAndConferences.map((talk) => (
                <li key={talk.id}>
                  <p className="body-text">
                    <bdi>{talk.title}</bdi>
                  </p>
                  <p className="meta-line">
                    <bdi>
                      {talk.venue} · {talk.date}
                    </bdi>
                    {talk.url ? (
                      <>
                        {' · '}
                        <a className="text-link" href={talk.url} target="_blank" rel="noopener noreferrer">
                          {t('viewCertificate')}
                        </a>
                      </>
                    ) : null}
                  </p>
                </li>
              ))}
            </ul>
          </div>
          <div className="panel">
            <h3 className="row-title" dir="auto">
              {t('certifications')}
            </h3>
            <ul className="row-list">
              {profile.certifications.map((cert) => (
                <li key={cert.title}>
                  <p className="body-text">
                    <bdi>{cert.title}</bdi>
                  </p>
                  <p className="meta-line">
                    <bdi>
                      {cert.issuer} · {cert.year}
                    </bdi>
                    {cert.url ? (
                      <>
                        {' · '}
                        <a className="text-link" href={cert.url} target="_blank" rel="noopener noreferrer">
                          {cert.url.startsWith('/') ? t('viewCertificate') : t('verifyCertificate')}
                        </a>
                      </>
                    ) : null}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </PageSection>
    </div>
  );
}
