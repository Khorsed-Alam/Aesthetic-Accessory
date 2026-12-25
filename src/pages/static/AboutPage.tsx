import { ArrowRight, CheckCircle2, Gem, Heart, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Container } from '@/components/layout/Container';
import { SectionHeading } from '@/components/layout/SectionHeading';
import { SectionWrapper } from '@/components/layout/SectionWrapper';
import { Badge } from '@/components/ui/badge';
import { Breadcrumb } from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { BRAND, ROUTES } from '@/lib/constants';

const promises = [
  {
    icon: Gem,
    title: 'Curated Designs',
    text: 'Handpicked necklaces, earrings, rings, and hair pieces for both daily wear and special occasions.',
  },
  {
    icon: ShieldCheck,
    title: 'Kid-Safe Comfort',
    text: 'Soft-grip clips, lightweight charms, and smooth edges designed gently for little ones.',
  },
  {
    icon: Sparkles,
    title: 'Flexible Payments',
    text: 'Cash on Delivery, bKash, Nagad, and gateway checkout planned for seamless ordering across Bangladesh.',
  },
  {
    icon: Truck,
    title: 'Careful Packaging',
    text: 'Every order is quality-checked and cushioned in our signature blush box before dispatch.',
  },
];

const commitments = [
  'Nickel-free & skin-friendly finishes',
  'Placeholder 7-day easy exchange policy',
  'Hand-checked before dispatch',
  'Gift-ready blush packaging',
];

/**
 * About Us page reproducing Stitch `about_us/code.html`.
 */
export function AboutPage() {
  return (
    <>
      <SectionWrapper surface="blush" spacing="lg" bordered>
        <Container className="flex flex-col gap-gutter-md">
          <Breadcrumb items={[{ label: 'Home', to: ROUTES.home }, { label: 'About Us' }]} />
          <div className="grid grid-cols-1 items-center gap-gutter-xl lg:grid-cols-12">
            <div className="flex flex-col items-start gap-gutter-md lg:col-span-7">
              <Badge variant="default">Our Story · {BRAND.name}</Badge>
              <h1 className="font-headline text-display-lg-mobile text-on-surface lg:text-display-lg">
                A Little Beauty, A Lot of Happiness.
              </h1>
              <p className="max-w-prose font-body text-body-lg text-on-surface-variant">
                Welcome to {BRAND.name}, where beauty, creativity, and trust come together. We
                believe that every little accessory can make a special moment more
                beautiful—bringing stylish accessories for women and children into one welcoming
                destination.
              </p>
              <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
                <span className="font-title text-title-md text-primary">{BRAND.taglineEn}</span>
                <span className="text-outline-variant" aria-hidden="true">
                  ·
                </span>
                <span className="font-label text-label-md text-on-surface">{BRAND.sloganBn}</span>
              </div>
            </div>
            <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-bright shadow-[var(--shadow-ambient)] lg:col-span-5">
              <div className="aspect-[4/3] w-full overflow-hidden">
                <img
                  src="/images/stitch/stitch-01.png"
                  alt="Curated rose-gold jewelry and blush silk ribbon"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </Container>
      </SectionWrapper>

      {/* Mission & Vision */}
      <SectionWrapper surface="default" spacing="lg">
        <Container className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2">
          <div className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-bright p-gutter-xl">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary-container text-primary">
              <Heart className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <h2 className="font-headline text-headline-sm text-on-surface">Our Mission</h2>
            <p className="font-body text-body-md text-on-surface-variant">
              To make thoughtfully curated, skin-friendly jewelry and everyday hair accessories
              accessible across Bangladesh—combining fair pricing, warm customer care, and reliable
              doorstep delivery.
            </p>
          </div>
          <div className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-bright p-gutter-xl">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary-container text-primary">
              <Sparkles className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <h2 className="font-headline text-headline-sm text-on-surface">Our Vision</h2>
            <p className="font-body text-body-md text-on-surface-variant">
              To become every family&apos;s trusted accessory boutique—where mothers and daughters
              alike discover pieces that celebrate everyday joy, festive milestones, and personal
              style.
            </p>
          </div>
        </Container>
      </SectionWrapper>

      {/* Why Choose Us */}
      <SectionWrapper surface="bright" spacing="lg" bordered>
        <Container>
          <SectionHeading eyebrow="The Aesthetic Promise" title="Why Choose Us" align="center" />
          <div className="grid grid-cols-1 gap-gutter-lg sm:grid-cols-2 lg:grid-cols-4">
            {promises.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex flex-col gap-gutter-sm rounded-lg border border-outline-variant bg-surface p-gutter-lg"
                >
                  <Icon className="h-6 w-6 text-primary" strokeWidth={1.5} aria-hidden="true" />
                  <h3 className="font-title text-title-md text-on-surface">{item.title}</h3>
                  <p className="font-body text-body-md text-on-surface-variant">{item.text}</p>
                </div>
              );
            })}
          </div>
        </Container>
      </SectionWrapper>

      {/* Quality Commitment */}
      <SectionWrapper surface="default" spacing="lg">
        <Container className="grid grid-cols-1 items-center gap-gutter-xl lg:grid-cols-12">
          <div className="flex flex-col gap-gutter-md lg:col-span-6">
            <span className="font-label text-label-md uppercase tracking-widest text-secondary">
              Quality Assurance
            </span>
            <h2 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
              Our Product Quality Commitment
            </h2>
            <p className="max-w-prose font-body text-body-md text-on-surface-variant">
              Every clasp, pearl setting, and hair-clip spring is inspected before dispatch. Women’s
              pieces highlight nickel-free finishes with lasting rose-gold and rhodium tones, while
              kids’ accessories focus on gentle fabrics and smooth clasps.
            </p>
            <ul className="grid grid-cols-1 gap-gutter-xs sm:grid-cols-2">
              {commitments.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-gutter-xs font-body text-body-md text-on-surface"
                >
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-success"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 lg:col-span-6">
            <Link
              to={ROUTES.women}
              className="group flex flex-col overflow-hidden rounded-xl border border-outline-variant bg-surface-bright transition-colors hover:border-rose-gold"
            >
              <div className="aspect-[4/3] overflow-hidden">
                <img
                  src="/images/stitch/stitch-09.png"
                  alt="Women's Collection"
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-surface-enter group-hover:scale-105"
                />
              </div>
              <div className="flex items-center justify-between p-gutter-md">
                <span className="font-title text-title-md text-on-surface">Women&apos;s</span>
                <ArrowRight className="h-4 w-4 text-primary" strokeWidth={1.5} aria-hidden="true" />
              </div>
            </Link>
            <Link
              to={ROUTES.kids}
              className="group flex flex-col overflow-hidden rounded-xl border border-outline-variant bg-surface-bright transition-colors hover:border-rose-gold"
            >
              <div className="aspect-[4/3] overflow-hidden">
                <img
                  src="/images/stitch/stitch-10.png"
                  alt="Kids Collection"
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-surface-enter group-hover:scale-105"
                />
              </div>
              <div className="flex items-center justify-between p-gutter-md">
                <span className="font-title text-title-md text-on-surface">Kids&apos;</span>
                <ArrowRight className="h-4 w-4 text-primary" strokeWidth={1.5} aria-hidden="true" />
              </div>
            </Link>
          </div>
        </Container>
      </SectionWrapper>

      {/* Bottom CTA */}
      <SectionWrapper surface="blush" spacing="lg" bordered>
        <Container className="flex flex-col items-center gap-gutter-md text-center">
          <p className="font-label text-label-md uppercase tracking-widest text-secondary">
            {BRAND.taglineEn}
          </p>
          <h2 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
            Discover Your Next Favorite Piece
          </h2>
          <p className="max-w-prose font-body text-body-md text-on-surface-variant">
            Browse curated necklaces, earrings, hair accessories, and kids&apos; gift sets designed
            to brighten everyday moments.
          </p>
          <Button asChild size="lg">
            <Link to={ROUTES.products}>
              <span>Shop Now</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </Button>
        </Container>
      </SectionWrapper>
    </>
  );
}
