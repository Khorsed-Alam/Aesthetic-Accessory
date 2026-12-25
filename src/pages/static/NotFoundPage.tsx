import { Home, SearchX, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { Container } from '@/components/layout/Container';
import { SectionWrapper } from '@/components/layout/SectionWrapper';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/constants';

/**
 * 404 Page Not Found reproducing Stitch `404_page_not_found/code.html`.
 */
export function NotFoundPage() {
  return (
    <SectionWrapper surface="default" spacing="lg">
      <Container>
        <EmptyState
          icon={<SearchX className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />}
          title="Oops! This Page Could Not Be Found"
          description="It looks like the accessory or page you're looking for has moved or is no longer on display. Let's guide you back to something lovely."
          action={
            <div className="flex flex-col items-center gap-gutter-md">
              <div className="flex flex-wrap justify-center gap-gutter-sm">
                <Button asChild>
                  <Link to={ROUTES.home}>
                    <Home className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>Back to Home</span>
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to={ROUTES.products}>
                    <ShoppingBag className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>Continue Shopping</span>
                  </Link>
                </Button>
              </div>
              <div className="flex flex-wrap justify-center gap-gutter-sm pt-gutter-xs">
                <Link
                  to={ROUTES.women}
                  className="font-label text-label-md text-primary hover:underline"
                >
                  Women&apos;s Collection
                </Link>
                <span className="text-outline-variant" aria-hidden="true">
                  ·
                </span>
                <Link
                  to={ROUTES.kids}
                  className="font-label text-label-md text-primary hover:underline"
                >
                  Kids Collection
                </Link>
                <span className="text-outline-variant" aria-hidden="true">
                  ·
                </span>
                <Link
                  to={ROUTES.newArrivals}
                  className="font-label text-label-md text-primary hover:underline"
                >
                  New Arrivals
                </Link>
                <span className="text-outline-variant" aria-hidden="true">
                  ·
                </span>
                <Link
                  to={ROUTES.contact}
                  className="font-label text-label-md text-primary hover:underline"
                >
                  Contact Support
                </Link>
              </div>
            </div>
          }
        />
      </Container>
    </SectionWrapper>
  );
}
