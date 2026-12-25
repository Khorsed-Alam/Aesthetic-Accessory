import { ArrowRight, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Container } from '@/components/layout/Container';
import { PageHeader } from '@/components/layout/PageHeader';
import { SectionWrapper } from '@/components/layout/SectionWrapper';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { POLICY_DOCUMENTS } from '@/data';
import { ROUTES } from '@/lib/constants';

export interface PolicyPageProps {
  policyKey: 'shipping-policy' | 'return-policy' | 'privacy-policy' | 'terms';
}

/**
 * Reusable Store Policy & Legal document page serving `/shipping-policy`,
 * `/return-policy`, `/privacy-policy`, and `/terms` matching Stitch exports.
 */
export function PolicyPage({ policyKey }: PolicyPageProps) {
  const doc = POLICY_DOCUMENTS[policyKey];

  return (
    <>
      <PageHeader
        title={doc.title}
        subtitle={doc.subtitle}
        breadcrumbs={[{ label: 'Home', to: ROUTES.home }, { label: doc.title }]}
        meta={<Badge variant="warning">{doc.eyebrow}</Badge>}
      />

      <SectionWrapper surface="default" spacing="lg">
        <Container className="flex flex-col gap-gutter-xl">
          <div className="flex items-start gap-gutter-sm rounded-lg border border-outline-variant bg-surface-container-low p-gutter-md">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-secondary"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <p className="font-label text-label-md text-on-surface-variant">{doc.notice}</p>
          </div>

          {doc.highlights && (
            <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-3">
              {doc.highlights.map((card) => (
                <div
                  key={card.title}
                  className="flex flex-col gap-0.5 rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg"
                >
                  <span className="font-label text-label-md uppercase tracking-wider text-secondary">
                    {card.title}
                  </span>
                  <span className="font-headline text-headline-sm text-on-surface">
                    {card.value}
                  </span>
                  <span className="font-label text-label-md text-on-surface-variant">
                    {card.note}
                  </span>
                </div>
              ))}
            </div>
          )}

          {doc.table && (
            <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface-bright">
              <table className="w-full min-w-[420px] border-collapse text-left">
                <thead className="border-b border-outline-variant bg-surface-container-low">
                  <tr>
                    {doc.table.headers.map((header) => (
                      <th
                        key={header}
                        className="px-gutter-lg py-gutter-md font-label text-label-lg text-on-surface"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {doc.table.rows.map((row) => (
                    <tr key={row[0]}>
                      {row.map((cell, idx) => (
                        <td
                          key={`${row[0]}-${idx}`}
                          className="px-gutter-lg py-gutter-md font-body text-body-md text-on-surface-variant"
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
            {/* Contents Sidebar */}
            <aside className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg lg:sticky lg:top-24 lg:col-span-4">
              <h2 className="mb-gutter-sm font-title text-title-md text-on-surface">Contents</h2>
              <ul className="flex flex-col gap-gutter-xs">
                {doc.sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="block rounded-DEFAULT px-gutter-sm py-1 font-label text-label-md text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-primary"
                    >
                      {section.heading}
                    </a>
                  </li>
                ))}
              </ul>
              <div className="mt-gutter-md border-t border-outline-variant pt-gutter-md">
                <Link
                  to={doc.relatedLink.to}
                  className="inline-flex items-center gap-1 font-label text-label-md text-primary hover:underline"
                >
                  <span>{doc.relatedLink.label}</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </div>
            </aside>

            {/* Sections */}
            <article className="flex flex-col gap-gutter-lg rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg sm:p-gutter-xl lg:col-span-8">
              {doc.sections.map((section) => (
                <section key={section.id} id={section.id} className="scroll-mt-24 space-y-2">
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    {section.heading}
                  </h2>
                  {section.paragraphs.map((paragraph) => (
                    <p
                      key={paragraph}
                      className="font-body text-body-md text-on-surface-variant leading-relaxed"
                    >
                      {paragraph}
                    </p>
                  ))}
                  {section.bullets && (
                    <ul className="list-disc space-y-1 pl-5 font-body text-body-md text-on-surface-variant">
                      {section.bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}

              <div className="border-t border-outline-variant pt-gutter-md">
                <Button asChild variant="outline">
                  <Link to={ROUTES.contact}>Contact Support</Link>
                </Button>
              </div>
            </article>
          </div>
        </Container>
      </SectionWrapper>
    </>
  );
}
