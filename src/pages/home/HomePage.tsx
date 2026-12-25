import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Camera, Heart, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LoadingState } from '@/components/common/LoadingState';
import { Container } from '@/components/layout/Container';
import { SectionHeading } from '@/components/layout/SectionHeading';
import { SectionWrapper } from '@/components/layout/SectionWrapper';
import { CategoryCard } from '@/components/product/CategoryCard';
import { CategoryGrid } from '@/components/product/CategoryGrid';
import { ProductCard } from '@/components/product/ProductCard';
import { RatingStars } from '@/components/product/RatingStars';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { INSTAGRAM_GALLERY, SAMPLE_TESTIMONIALS } from '@/data';
import { BRAND, categoryPath, productPath, ROUTES } from '@/lib/constants';
import { getProductBadge } from '@/lib/product-utils';
import type { LiveProduct } from '@/services/catalog.mapper';
import { fetchHomeCatalogSections } from '@/services/catalog.service';
import { useCartStore, useWishlistStore } from '@/stores';

/**
 * Customer-facing Homepage reproducing Stitch `homepage/code.html` Sections A–J.
 * Product & category sections hydrate live from Supabase (`storefront_products`, `categories`).
 */
export function HomePage() {
  const addItem = useCartStore((s) => s.addItem);
  const wishlistItems = useWishlistStore((s) => s.items);
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);

  const homeQuery = useQuery({
    queryKey: ['catalog', 'home'],
    queryFn: fetchHomeCatalogSections,
  });

  const categories = (homeQuery.data?.categories ?? []).slice(0, 8);
  const featuredProducts = homeQuery.data?.featured ?? [];
  const newArrivals = homeQuery.data?.newArrivals ?? [];
  const bestSellers = homeQuery.data?.bestSellers ?? [];

  const isWishlisted = (productId: string) =>
    wishlistItems.some((item) => item.productId === productId);

  const renderProductCard = (product: LiveProduct, hideBadge = false) => {
    const badge = hideBadge ? undefined : getProductBadge(product);
    return (
      <ProductCard
        key={product.id}
        title={product.name}
        price={product.price}
        compareAtPrice={product.compareAtPrice}
        imageUrl={product.images[0]?.url}
        imageAlt={product.images[0]?.alt ?? product.name}
        to={productPath(product.slug)}
        badge={badge?.kind}
        badgeLabel={badge?.label}
        rating={product.reviewCount > 0 ? (product.reviewAverage ?? undefined) : undefined}
        reviewCount={product.reviewCount > 0 ? product.reviewCount : undefined}
        inStock={product.availability !== 'out_of_stock'}
        isWishlisted={isWishlisted(product.id)}
        onToggleWishlist={() => toggleWishlist(product.id)}
        onAddToCart={() => addItem(product)}
      />
    );
  };

  return (
    <>
      {/* Section A: Hero Banner */}
      <SectionWrapper surface="blush" spacing="none" className="border-b border-outline-variant">
        <Container className="grid grid-cols-1 items-center gap-gutter-xl py-section-sm lg:grid-cols-12 lg:py-section-lg">
          <div className="flex flex-col items-start gap-gutter-md lg:col-span-6">
            <Badge variant="default" className="gap-1.5">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>{BRAND.taglineEn}</span>
            </Badge>
            <h1 className="font-headline text-display-lg-mobile text-on-surface text-balance lg:text-display-lg">
              Add a Little Beauty to Every Moment.
            </h1>
            <p className="max-w-prose font-body text-body-lg text-on-surface-variant text-pretty">
              Discover beautiful accessories for women and little ones. Find something special for
              every occasion.
            </p>
            <p className="font-label text-label-md text-primary">{BRAND.sloganBn}</p>
            <div className="flex w-full flex-col gap-gutter-sm pt-gutter-xs sm:w-auto sm:flex-row">
              <Button asChild size="lg">
                <Link to={ROUTES.women}>
                  <span>Shop Women</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to={ROUTES.kids}>Shop Kids</Link>
              </Button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-xl border border-outline-variant bg-surface-bright shadow-[var(--shadow-ambient)]">
              <div className="aspect-[4/3] w-full overflow-hidden">
                <img
                  src="/images/stitch/stitch-01.png"
                  alt="Curated rose-gold necklaces, freshwater pearl earrings, and blush silk ribbon"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-gutter-md gap-y-1 border-t border-outline-variant bg-surface-bright px-gutter-md py-gutter-sm">
                <span className="whitespace-nowrap font-label text-label-md text-on-surface">
                  Women &amp; Kids Boutique
                </span>
                <img
                  src="/images/stitch/brand-slogan-bn.png"
                  alt={BRAND.sloganBn}
                  className="h-5 w-auto shrink-0 object-contain sm:h-6"
                />
              </div>
            </div>
          </div>
        </Container>
      </SectionWrapper>

      {/* Section B: Shop by Category */}
      <SectionWrapper surface="default" spacing="lg">
        <Container>
          <SectionHeading
            eyebrow="Curated Essentials"
            title="Shop by Category"
            subtitle="Curated essentials for everyday grace and joyful little moments."
            align="center"
          />
          {homeQuery.isLoading ? (
            <LoadingState label="Loading categories…" />
          ) : (
            <CategoryGrid columns={4}>
              {categories.map((category) => (
                <CategoryCard
                  key={category.id}
                  title={category.name}
                  to={categoryPath(category.slug)}
                  imageUrl={category.image_url}
                  imageAlt={category.name}
                  actionLabel="Explore"
                />
              ))}
            </CategoryGrid>
          )}
        </Container>
      </SectionWrapper>

      {/* Section C: Featured Products */}
      <SectionWrapper surface="bright" spacing="lg" bordered>
        <Container>
          <SectionHeading
            eyebrow="Handpicked Favorites"
            title="Featured Products"
            subtitle="Handpicked favorites styled for women and parents across Bangladesh."
            action={
              <Button asChild variant="outline">
                <Link to={ROUTES.products}>
                  <span>View All Products</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </Link>
              </Button>
            }
          />
          {homeQuery.isLoading ? (
            <LoadingState label="Loading featured products…" />
          ) : (
            <div className="grid grid-cols-2 items-stretch gap-gutter-md lg:grid-cols-4 lg:gap-gutter-lg">
              {featuredProducts.map((product) => renderProductCard(product))}
            </div>
          )}
        </Container>
      </SectionWrapper>

      {/* Section D: Women's Collection Editorial Split */}
      <SectionWrapper surface="default" spacing="lg">
        <Container>
          <div className="grid grid-cols-1 items-center gap-gutter-xl overflow-hidden rounded-xl border border-outline-variant bg-surface-bright lg:grid-cols-12">
            <div className="aspect-[4/3] w-full overflow-hidden bg-surface-container-low lg:col-span-6 lg:aspect-auto lg:h-full">
              <img
                src="/images/stitch/stitch-09.png"
                alt="Woman wearing dainty rose-gold necklace and minimalist rings"
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-col items-start gap-gutter-md p-gutter-lg lg:col-span-6 lg:p-gutter-xl">
              <span className="font-label text-label-md uppercase tracking-widest text-secondary">
                Women&apos;s Collection
              </span>
              <h2 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
                Elegance in Every Detail
              </h2>
              <p className="max-w-prose font-body text-body-md text-on-surface-variant">
                Explore our beautiful collection of everyday and occasion-ready accessories—from
                fine rose-gold chains and stackable rings to pearl drop earrings.
              </p>
              <div className="grid w-full grid-cols-2 gap-gutter-md pt-gutter-xs">
                <Link
                  to={categoryPath('women-necklaces')}
                  className="flex flex-col gap-0.5 rounded-lg border border-outline-variant bg-surface-container-low p-gutter-md transition-colors hover:border-rose-gold"
                >
                  <span className="font-title text-title-md text-on-surface">Necklaces</span>
                  <span className="font-label text-label-md text-primary">Explore Collection</span>
                </Link>
                <Link
                  to={categoryPath('women-earrings')}
                  className="flex flex-col gap-0.5 rounded-lg border border-outline-variant bg-surface-container-low p-gutter-md transition-colors hover:border-rose-gold"
                >
                  <span className="font-title text-title-md text-on-surface">Earrings</span>
                  <span className="font-label text-label-md text-primary">Explore Collection</span>
                </Link>
              </div>
              <Button asChild size="lg" className="mt-gutter-xs">
                <Link to={ROUTES.women}>
                  <span>Shop Women&apos;s Collection</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </Container>
      </SectionWrapper>

      {/* Section E: Kids Collection Editorial Split */}
      <SectionWrapper surface="tinted" spacing="lg" bordered>
        <Container>
          <div className="grid grid-cols-1 items-center gap-gutter-xl overflow-hidden rounded-xl border border-outline-variant bg-surface-bright lg:grid-cols-12">
            <div className="order-2 flex flex-col items-start gap-gutter-md p-gutter-lg lg:order-1 lg:col-span-6 lg:p-gutter-xl">
              <span className="font-label text-label-md uppercase tracking-widest text-secondary">
                Kids Collection
              </span>
              <h2 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
                Little Accessories, Big Smiles!
              </h2>
              <p className="max-w-prose font-body text-body-md text-on-surface-variant">
                Beautiful and playful accessories for your little ones. Gentle-grip floral hair
                clips, soft ribbon headbands, and colorful charm bracelets crafted with comfort in
                mind.
              </p>
              <div className="flex flex-wrap gap-gutter-sm">
                <Badge variant="default">Gentle Hair Clips</Badge>
                <Badge variant="default">Soft Bow Headbands</Badge>
                <Badge variant="default">Beaded Bracelets</Badge>
              </div>
              <Button asChild size="lg" className="mt-gutter-xs">
                <Link to={ROUTES.kids}>
                  <span>Explore Kids Collection</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </Button>
            </div>
            <div className="order-1 aspect-[4/3] w-full overflow-hidden bg-surface-container-low lg:order-2 lg:col-span-6 lg:aspect-auto lg:h-full">
              <img
                src="/images/stitch/stitch-10.png"
                alt="Smiling young girl wearing pastel floral hair clips and beaded bracelet"
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </Container>
      </SectionWrapper>

      {/* Section F: New Arrivals */}
      <SectionWrapper surface="default" spacing="lg">
        <Container>
          <SectionHeading
            eyebrow="Just Added"
            title="New Arrivals"
            subtitle="Freshly curated pieces just added to our boutique."
            action={
              <Button asChild variant="outline">
                <Link to={ROUTES.newArrivals}>View All New</Link>
              </Button>
            }
          />
          {homeQuery.isLoading ? (
            <LoadingState label="Loading new arrivals…" />
          ) : (
            <div className="grid grid-cols-2 items-stretch gap-gutter-md lg:grid-cols-4 lg:gap-gutter-lg">
              {newArrivals.map((product) => renderProductCard(product))}
            </div>
          )}
        </Container>
      </SectionWrapper>

      {/* Section G: Best Sellers */}
      <SectionWrapper surface="bright" spacing="lg" bordered>
        <Container>
          <SectionHeading
            eyebrow="Community Favorites"
            title="Best Sellers"
            subtitle="Most-loved pieces featured across our Women's and Kids' collections."
            action={
              <Button asChild variant="outline">
                <Link to={ROUTES.bestSellers}>View Best Sellers</Link>
              </Button>
            }
          />
          {homeQuery.isLoading ? (
            <LoadingState label="Loading best sellers…" />
          ) : (
            <div className="grid grid-cols-2 items-stretch gap-gutter-md lg:grid-cols-4 lg:gap-gutter-lg">
              {bestSellers.map((product) => renderProductCard(product, true))}
            </div>
          )}
        </Container>
      </SectionWrapper>

      {/* Section H: Promotional Banner */}
      <SectionWrapper surface="blush" spacing="lg" bordered>
        <Container className="grid grid-cols-1 items-center gap-gutter-xl lg:grid-cols-12">
          <div className="flex flex-col items-start gap-gutter-md lg:col-span-7">
            <Badge variant="sale">Seasonal Offer · Preview</Badge>
            <h2 className="font-headline text-headline-lg-mobile text-on-surface text-balance lg:text-headline-lg">
              Something Beautiful is Waiting for You!
            </h2>
            <p className="max-w-prose font-body text-body-lg text-on-surface-variant">
              Enjoy curated gift-ready packaging inspiration and explore sample bundle previews
              across women&apos;s and kids&apos; collections.
            </p>
            <div className="flex flex-wrap gap-gutter-sm pt-gutter-xs">
              <Button asChild size="lg">
                <Link to={ROUTES.offers}>
                  <span>Explore Offers</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to={ROUTES.products}>Browse All Accessories</Link>
              </Button>
            </div>
          </div>
          <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-bright shadow-[var(--shadow-ambient)] lg:col-span-5">
            <div className="aspect-[4/3] w-full overflow-hidden">
              <img
                src="/images/stitch/stitch-12.png"
                alt="Curated rose-gold jewelry, pearl hairpins, and blush gift pouches"
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </Container>
      </SectionWrapper>

      {/* Section I: Customer Testimonials (explicit design placeholder labels) */}
      <SectionWrapper surface="default" spacing="lg">
        <Container>
          <SectionHeading
            eyebrow="Design Placeholders"
            title="Loved by Our Customers"
            subtitle="Sample Customer Reviews (Design Placeholders)"
            align="center"
          />
          <div className="grid grid-cols-1 items-stretch gap-gutter-lg md:grid-cols-3">
            {SAMPLE_TESTIMONIALS.map((item) => (
              <article
                key={item.id}
                className="flex h-full flex-col gap-gutter-md rounded-lg border border-outline-variant bg-surface-bright p-gutter-lg"
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <RatingStars rating={item.rating} size="sm" />
                  <Heart className="h-4 w-4 text-rose-gold" strokeWidth={1.5} aria-hidden="true" />
                </div>
                <blockquote className="flex-1 font-body text-body-md text-on-surface">
                  “{item.quote}”
                </blockquote>
                <div className="border-t border-outline-variant pt-gutter-sm">
                  <p className="font-title text-title-md text-on-surface">{item.name}</p>
                  <p className="font-label text-label-md text-on-surface-variant">
                    {item.city} · {item.label}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </Container>
      </SectionWrapper>

      {/* Section J: Instagram / Style Gallery */}
      <SectionWrapper surface="bright" spacing="lg" bordered>
        <Container>
          <SectionHeading
            eyebrow="Community Gallery"
            title="Follow Our Style"
            subtitle="Daily styling inspiration from @aesthetic.accessory (placeholder handle)"
            align="center"
          />
          <div className="grid grid-cols-2 gap-gutter-sm sm:grid-cols-3 lg:grid-cols-6 lg:gap-gutter-md">
            {INSTAGRAM_GALLERY.map((tile) => (
              <Link
                key={tile.id}
                to={tile.to}
                className="group relative aspect-square overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <img
                  src={tile.imageUrl}
                  alt={tile.alt}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-surface-enter group-hover:scale-105"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-dark-charcoal/0 text-surface-bright opacity-0 transition-all duration-state-change group-hover:bg-dark-charcoal/30 group-hover:opacity-100">
                  <Camera className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </Container>
      </SectionWrapper>
    </>
  );
}
