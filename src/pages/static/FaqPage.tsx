import { useMemo, useState } from 'react';
import { HelpCircle, SearchX } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { Container } from '@/components/layout/Container';
import { PageHeader } from '@/components/layout/PageHeader';
import { SectionWrapper } from '@/components/layout/SectionWrapper';
import { SearchBar } from '@/components/product/SearchBar';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { FAQ_GROUPS } from '@/data';
import { ROUTES } from '@/lib/constants';
import { cn } from '@/lib/utils';

/**
 * Frequently Asked Questions page reproducing Stitch `frequently_asked_questions/code.html`.
 */
export function FaqPage() {
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [query, setQuery] = useState('');

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQ_GROUPS.filter((g) => selectedTopic === 'all' || g.id === selectedTopic)
      .map((group) => ({
        ...group,
        items: group.items.filter(
          (item) =>
            !q || item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q)
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [selectedTopic, query]);

  return (
    <>
      <PageHeader
        title="Frequently Asked Questions"
        subtitle="Find clear answers about browsing, upcoming checkout & payment options, placeholder shipping estimates, and product care."
        breadcrumbs={[{ label: 'Home', to: ROUTES.home }, { label: 'FAQ' }]}
      />

      <SectionWrapper surface="default" spacing="lg">
        <Container className="flex max-w-4xl flex-col gap-gutter-lg">
          <SearchBar
            value={query}
            onChange={setQuery}
            onSearch={setQuery}
            placeholder="Search frequently asked questions…"
            ariaLabel="Search FAQs"
          />

          <div className="flex flex-wrap gap-gutter-xs">
            <button
              type="button"
              onClick={() => setSelectedTopic('all')}
              className={cn(
                'rounded-full border px-gutter-md py-gutter-xs font-label text-label-md transition-colors cursor-pointer',
                selectedTopic === 'all'
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-outline-variant bg-surface-bright text-on-surface hover:border-primary hover:text-primary'
              )}
            >
              All Topics
            </button>
            {FAQ_GROUPS.map((group) => (
              <button
                key={group.id}
                type="button"
                onClick={() => setSelectedTopic(group.id)}
                className={cn(
                  'rounded-full border px-gutter-md py-gutter-xs font-label text-label-md transition-colors cursor-pointer',
                  selectedTopic === group.id
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-outline-variant bg-surface-bright text-on-surface hover:border-primary hover:text-primary'
                )}
              >
                {group.title}
              </button>
            ))}
          </div>

          {filteredGroups.length > 0 ? (
            <div className="flex flex-col gap-gutter-lg">
              {filteredGroups.map((group) => (
                <section
                  key={group.id}
                  className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg"
                >
                  <div className="mb-gutter-sm flex items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      {group.title}
                    </h2>
                    <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                      {group.items.length} {group.items.length === 1 ? 'Question' : 'Questions'}
                    </span>
                  </div>
                  <Accordion type="single" collapsible>
                    {group.items.map((item) => (
                      <AccordionItem key={item.id} value={item.id}>
                        <AccordionTrigger>{item.question}</AccordionTrigger>
                        <AccordionContent>{item.answer}</AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </section>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<SearchX className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />}
              title="No Matching Questions Found"
              description="Try a different keyword or reset your filters to browse all FAQ topics."
              action={
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setQuery('');
                    setSelectedTopic('all');
                  }}
                >
                  Show All Questions
                </Button>
              }
            />
          )}

          <div className="flex flex-col items-start justify-between gap-gutter-md rounded-xl border border-outline-variant bg-surface-container-low p-gutter-lg sm:flex-row sm:items-center">
            <div className="flex items-start gap-gutter-sm">
              <HelpCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <div>
                <h2 className="font-title text-title-md text-on-surface">Still Have Questions?</h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Visit our Contact page for placeholder support details and inquiry preview.
                </p>
              </div>
            </div>
            <Button asChild variant="outline">
              <Link to={ROUTES.contact}>Contact Support</Link>
            </Button>
          </div>
        </Container>
      </SectionWrapper>
    </>
  );
}
