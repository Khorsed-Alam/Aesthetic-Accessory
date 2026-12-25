import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CheckCircle2,
  Globe,
  HelpCircle,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { Container } from '@/components/layout/Container';
import { PageHeader } from '@/components/layout/PageHeader';
import { SectionWrapper } from '@/components/layout/SectionWrapper';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { BRAND, ROUTES } from '@/lib/constants';

const contactSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name.'),
  phone: z.string().trim().min(7, 'Please enter a valid phone number.'),
  email: z.string().trim().email('Please enter a valid email address.'),
  subject: z.string().trim().min(1, 'Please choose a topic.'),
  message: z.string().trim().min(10, 'Please write a brief message (at least 10 characters).'),
});

type ContactFormValues = z.infer<typeof contactSchema>;

/**
 * Contact Us page reproducing Stitch `contact_us/code.html`.
 * Submissions stay client-side in Phase 03 — Supabase persistence connects in later phases.
 */
export function ContactPage() {
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      fullName: '',
      phone: '',
      email: '',
      subject: '',
      message: '',
    },
  });

  const onSubmit = () => {
    setSubmitted(true);
    reset();
  };

  return (
    <>
      <PageHeader
        title="We'd Love to Hear From You!"
        subtitle="Have a question about an accessory, gift wrapping, sizing, or delivery? Send us a note below."
        breadcrumbs={[{ label: 'Home', to: ROUTES.home }, { label: 'Contact Us' }]}
      />

      <SectionWrapper surface="default" spacing="lg">
        <Container className="grid grid-cols-1 gap-gutter-xl lg:grid-cols-12">
          {/* Contact Form */}
          <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg sm:p-gutter-xl lg:col-span-7">
            {submitted ? (
              <div className="flex flex-col items-start gap-gutter-md py-gutter-xl">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-success-container text-success">
                  <CheckCircle2 className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Thank You! Form Preview Submitted
                </h2>
                <p className="max-w-prose font-body text-body-md text-on-surface-variant">
                  This Phase 03 contact form validates inputs on the client side only and does not
                  transmit or store messages yet. Live Supabase messaging connects in a later phase.
                </p>
                <Button type="button" variant="outline" onClick={() => setSubmitted(false)}>
                  Send Another Note
                </Button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit(onSubmit)}
                noValidate
                className="flex flex-col gap-gutter-md"
              >
                <div>
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Send Us a Message
                  </h2>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Fill out the form below. Client-side validation is active; server submission
                    activates after Phase 03.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                  <div className="flex flex-col gap-gutter-xs">
                    <Label htmlFor="contact-name">Full Name *</Label>
                    <Input
                      id="contact-name"
                      placeholder="Your full name"
                      aria-invalid={Boolean(errors.fullName)}
                      {...register('fullName')}
                    />
                    {errors.fullName && (
                      <p className="font-label text-label-md text-error">
                        {errors.fullName.message}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <Label htmlFor="contact-phone">Phone Number *</Label>
                    <Input
                      id="contact-phone"
                      placeholder="+880 1XXX-XXXXXX"
                      aria-invalid={Boolean(errors.phone)}
                      {...register('phone')}
                    />
                    {errors.phone && (
                      <p className="font-label text-label-md text-error">{errors.phone.message}</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <Label htmlFor="contact-email">Email *</Label>
                  <Input
                    id="contact-email"
                    type="email"
                    placeholder="you@example.com"
                    aria-invalid={Boolean(errors.email)}
                    {...register('email')}
                  />
                  {errors.email && (
                    <p className="font-label text-label-md text-error">{errors.email.message}</p>
                  )}
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <Label htmlFor="contact-subject">Subject *</Label>
                  <select
                    id="contact-subject"
                    aria-invalid={Boolean(errors.subject)}
                    className="h-10 w-full rounded-DEFAULT border border-outline-variant bg-surface-bright px-gutter-md font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    {...register('subject')}
                  >
                    <option value="">Select a topic</option>
                    <option value="order">Order Inquiry &amp; Tracking</option>
                    <option value="product">Product &amp; Sizing Question</option>
                    <option value="return">Return &amp; Exchange Request</option>
                    <option value="gift">Gift Wrapping &amp; Bulk Orders</option>
                    <option value="general">General Feedback</option>
                  </select>
                  {errors.subject && (
                    <p className="font-label text-label-md text-error">{errors.subject.message}</p>
                  )}
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <Label htmlFor="contact-message">Message *</Label>
                  <Textarea
                    id="contact-message"
                    rows={5}
                    placeholder="Tell us how we can help…"
                    aria-invalid={Boolean(errors.message)}
                    {...register('message')}
                  />
                  {errors.message && (
                    <p className="font-label text-label-md text-error">{errors.message.message}</p>
                  )}
                </div>

                <div className="pt-gutter-xs">
                  <Button type="submit" size="lg">
                    <Send className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Send Message (Preview)</span>
                  </Button>
                </div>
              </form>
            )}
          </div>

          {/* Contact Info Card (Explicit placeholders) */}
          <aside className="flex flex-col gap-gutter-lg lg:col-span-5">
            <div className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
              <div>
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Contact Information
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Placeholder store details are shown below until final business contact information
                  is confirmed.
                </p>
              </div>
              <ul className="flex flex-col gap-gutter-md">
                <li className="flex items-start gap-gutter-sm">
                  <Mail
                    className="mt-0.5 h-5 w-5 text-primary"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-title text-title-md text-on-surface">Email</p>
                    <p className="font-label text-label-md text-on-surface-variant">
                      {BRAND.contactPlaceholder.email}
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-gutter-sm">
                  <Phone
                    className="mt-0.5 h-5 w-5 text-primary"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-title text-title-md text-on-surface">Phone</p>
                    <p className="font-label text-label-md text-on-surface-variant">
                      {BRAND.contactPlaceholder.phone}
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-gutter-sm">
                  <MessageCircle
                    className="mt-0.5 h-5 w-5 text-primary"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-title text-title-md text-on-surface">WhatsApp</p>
                    <p className="font-label text-label-md text-on-surface-variant">
                      Link pending business setup
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-gutter-sm">
                  <Globe
                    className="mt-0.5 h-5 w-5 text-primary"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-title text-title-md text-on-surface">Social Channels</p>
                    <p className="font-label text-label-md text-on-surface-variant">
                      Facebook &amp; Instagram links pending
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-gutter-sm">
                  <MapPin
                    className="mt-0.5 h-5 w-5 text-primary"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-title text-title-md text-on-surface">Studio Location</p>
                    <p className="font-label text-label-md text-on-surface-variant">
                      {BRAND.contactPlaceholder.location}
                    </p>
                  </div>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-container-low p-gutter-lg">
              <div className="flex items-center gap-gutter-xs">
                <HelpCircle className="h-5 w-5 text-primary" strokeWidth={1.5} aria-hidden="true" />
                <h3 className="font-title text-title-md text-on-surface">Need a Quick Answer?</h3>
              </div>
              <p className="font-body text-body-md text-on-surface-variant">
                Check our FAQ for placeholder delivery timelines, payment plans, and exchange
                guidelines.
              </p>
              <Button asChild variant="outline" className="self-start">
                <Link to={ROUTES.faq}>Visit Help &amp; FAQ</Link>
              </Button>
            </div>
          </aside>
        </Container>
      </SectionWrapper>
    </>
  );
}
