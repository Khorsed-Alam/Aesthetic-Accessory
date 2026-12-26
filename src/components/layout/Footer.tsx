import { useState, type FormEvent } from 'react';
import { Camera, Globe, Mail, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Container } from '@/components/layout/Container';
import { Button } from '@/components/ui/button';
import { BRAND, ROUTES } from '@/lib/constants';

export interface FooterProps {
  showNewsletter?: boolean;
}

const quickLinks = [
  { label: 'Home', to: ROUTES.home },
  { label: 'Women', to: ROUTES.women },
  { label: 'Kids', to: ROUTES.kids },
  { label: 'New Arrivals', to: ROUTES.newArrivals },
  { label: 'Best Sellers', to: ROUTES.bestSellers },
  { label: 'Offers', to: ROUTES.offers },
];

const supportLinks = [
  { label: 'About Us', to: ROUTES.about },
  { label: 'Contact Us', to: ROUTES.contact },
  { label: 'Order Tracking', to: ROUTES.trackOrder },
  { label: 'FAQ', to: ROUTES.faq },
  { label: 'Shipping Policy', to: ROUTES.shippingPolicy },
  { label: 'Return & Exchange Policy', to: ROUTES.returnPolicy },
  { label: 'Privacy Policy', to: ROUTES.privacyPolicy },
  { label: 'Terms & Conditions', to: ROUTES.terms },
];

export function Footer({ showNewsletter = true }: FooterProps) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim()) return;
    // UI preview only — Supabase newsletter persistence wires up in Phase 03/08
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="border-t border-outline-variant bg-surface-bright">
      {showNewsletter && (
        <div className="border-b border-outline-variant bg-surface-container-low">
          <Container className="flex max-w-3xl flex-col items-center gap-gutter-md py-section-sm text-center lg:py-section-lg">
            <h2 className="font-headline text-headline-lg-mobile text-on-surface text-balance lg:text-headline-lg">
              Stay Connected with {BRAND.name}
            </h2>
            <p className="max-w-prose font-body text-body-md text-on-surface-variant">
              Be the first to know about new arrivals, seasonal gift boxes, and exclusive family
              offers.
            </p>
            <form
              onSubmit={handleSubscribe}
              className="flex w-full max-w-md flex-col items-stretch gap-gutter-sm pt-gutter-xs sm:flex-row sm:items-center"
            >
              <label className="relative flex flex-1 items-center">
                <Mail
                  className="pointer-events-none absolute left-gutter-md h-4 w-4 text-on-surface-variant"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-label="Email address"
                  placeholder="Enter your email address"
                  className="h-10 w-full rounded-full border border-outline-variant bg-surface-bright pl-10 pr-gutter-md py-gutter-sm font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </label>
              <Button type="submit" className="shrink-0">
                Subscribe
              </Button>
            </form>
            {subscribed && (
              <p role="status" className="font-label text-label-md text-success">
                Thanks! Newsletter submission will be connected in a later phase.
              </p>
            )}
          </Container>
        </div>
      )}

      <Container className="grid grid-cols-1 gap-gutter-xl py-section-sm sm:grid-cols-2 lg:grid-cols-4">
        {/* Column 1: Brand */}
        <div className="flex flex-col items-start gap-gutter-sm">
          <Link to={ROUTES.home} className="inline-flex items-center focus-visible:outline-none">
            <img
              src={BRAND.logoTransparent}
              alt={BRAND.name}
              className="h-20 w-auto object-contain sm:h-24"
            />
          </Link>
          <p className="font-body text-body-md text-on-surface-variant">
            Fashionable, trustworthy accessories for women and children—crafted to bring everyday
            joy.
          </p>
          <p className="font-label text-label-md text-on-surface-variant">{BRAND.taglineEn}</p>
        </div>

        {/* Column 2: Quick Links */}
        <div className="flex flex-col gap-gutter-sm">
          <h3 className="font-title text-title-md text-on-surface">Quick Links</h3>
          <ul className="flex flex-col gap-gutter-xs">
            {quickLinks.map((link) => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  className="inline-block py-1 font-body text-body-md text-on-surface-variant transition-colors duration-state-change hover:text-primary sm:py-0.5"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 3: Customer Support */}
        <div className="flex flex-col gap-gutter-sm">
          <h3 className="font-title text-title-md text-on-surface">Customer Support</h3>
          <ul className="flex flex-col gap-gutter-xs">
            {supportLinks.map((link) => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  className="inline-block py-1 font-body text-body-md text-on-surface-variant transition-colors duration-state-change hover:text-primary sm:py-0.5"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 4: Connect With Us (Placeholder values until real business details are set) */}
        <div className="flex flex-col gap-gutter-sm">
          <h3 className="font-title text-title-md text-on-surface">Connect With Us</h3>
          <p className="font-body text-body-md text-on-surface-variant">
            {BRAND.contactPlaceholder.location}
          </p>
          <p className="font-label text-label-md text-on-surface-variant">
            {BRAND.contactPlaceholder.email}
          </p>
          <p className="font-label text-label-md text-on-surface-variant">
            {BRAND.contactPlaceholder.phone}
          </p>
          <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
            <span className="inline-flex items-center gap-gutter-sm font-label text-label-lg text-on-surface-variant">
              <Globe className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              <span>Facebook (link pending)</span>
            </span>
            <span className="inline-flex items-center gap-gutter-sm font-label text-label-lg text-on-surface-variant">
              <Camera className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              <span>Instagram (link pending)</span>
            </span>
            <span className="inline-flex items-center gap-gutter-sm font-label text-label-lg text-on-surface-variant">
              <MessageCircle className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              <span>WhatsApp (link pending)</span>
            </span>
          </div>
        </div>
      </Container>

      <div className="border-t border-outline-variant bg-surface">
        <Container className="flex flex-col items-center justify-between gap-gutter-sm py-gutter-md text-center sm:flex-row">
          <p className="font-label text-label-md text-on-surface-variant">
            © 2026 {BRAND.name}. All Rights Reserved.
          </p>
          <p className="font-label text-label-md text-on-surface-variant">
            Cash on Delivery · bKash · Nagad · SSLCOMMERZ
          </p>
        </Container>
      </div>
    </footer>
  );
}
