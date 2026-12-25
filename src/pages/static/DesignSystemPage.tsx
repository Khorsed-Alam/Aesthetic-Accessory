import { useState } from 'react';
import { Info, MoreHorizontal, Sparkles } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { Container } from '@/components/layout/Container';
import { PageHeader } from '@/components/layout/PageHeader';
import { SectionHeading } from '@/components/layout/SectionHeading';
import { SectionWrapper } from '@/components/layout/SectionWrapper';
import { CategoryCard } from '@/components/product/CategoryCard';
import { CategoryGrid } from '@/components/product/CategoryGrid';
import { FilterSidebar } from '@/components/product/FilterSidebar';
import { ProductCard } from '@/components/product/ProductCard';
import { QuantitySelector } from '@/components/product/QuantitySelector';
import { SearchBar } from '@/components/product/SearchBar';
import { SortDropdown } from '@/components/product/SortDropdown';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Pagination } from '@/components/ui/pagination';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ROUTES } from '@/lib/constants';

const SWATCHES = [
  { name: 'Soft Blush Pink', hex: '#F8D7E3' },
  { name: 'Light Pink', hex: '#FCEAF0' },
  { name: 'Rose Pink', hex: '#D96C91' },
  { name: 'Rose Gold', hex: '#C58B85' },
  { name: 'Primary (Deep Rose)', hex: '#9D3C60' },
  { name: 'Warm White', hex: '#FFFAFC' },
  { name: 'Dark Charcoal', hex: '#352B30' },
  { name: 'Muted Gray', hex: '#82777D' },
];

const SAMPLE_CATEGORIES = [
  { value: 'necklaces', label: 'Necklaces & Chains' },
  { value: 'earrings', label: 'Earrings' },
  { value: 'bracelets', label: 'Bracelets' },
  { value: 'kids', label: 'Kids Accessories' },
];

const SAMPLE_COLORS = [
  { value: 'rose-gold', label: 'Rose Gold', swatchColor: '#C58B85' },
  { value: 'blush-pink', label: 'Blush Pink', swatchColor: '#F8D7E3' },
  { value: 'pearl', label: 'Pearl Ivory', swatchColor: '#FFF7F2' },
];

const SAMPLE_PRODUCTS = [
  {
    id: 'p1',
    title: 'Rose Petal Layered Necklace [Sample]',
    price: 890,
    compareAtPrice: 1150,
    badge: 'sale' as const,
    rating: 5,
    reviewCount: 24,
  },
  {
    id: 'p2',
    title: 'Freshwater Pearl Drop Earrings [Sample]',
    price: 650,
    badge: 'new' as const,
    rating: 4.5,
    reviewCount: 12,
  },
  {
    id: 'p3',
    title: 'Pastel Daisy Hair Clip Set [Sample]',
    price: 420,
    badge: 'kids-safe' as const,
    rating: 5,
    reviewCount: 19,
  },
  {
    id: 'p4',
    title: 'Aurora Rose-Gold Bracelet [Sample]',
    price: 750,
    compareAtPrice: 950,
    inStock: false,
    badge: 'out-of-stock' as const,
    rating: 4,
    reviewCount: 8,
  },
];

export function DesignSystemPage() {
  const [qty, setQty] = useState(1);
  const [page, setPage] = useState(2);
  const [sort, setSort] = useState('featured');
  const [selectedCats, setSelectedCats] = useState<string[]>(['necklaces']);
  const [selectedColors, setSelectedColors] = useState<string[]>(['rose-gold']);
  const [priceRange, setPriceRange] = useState<[number, number]>([300, 2200]);
  const [wishlisted, setWishlisted] = useState<Record<string, boolean>>({ p1: true });
  const [delivery, setDelivery] = useState('dhaka');

  const toggleItem = (list: string[], value: string, setter: (next: string[]) => void) => {
    setter(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  return (
    <>
      <PageHeader
        title="Design System & Components"
        subtitle="Phase 02 visual verification showcase matching the Aesthetic Accessory Google Stitch exports. Sample cards use labeled placeholders."
        breadcrumbs={[{ label: 'Home', to: ROUTES.home }, { label: 'Design System' }]}
        meta={<Badge variant="status">Phase 02 Preview</Badge>}
      />

      {/* Color Palette */}
      <SectionWrapper surface="default" spacing="sm">
        <Container>
          <SectionHeading
            eyebrow="Tokens"
            title="Color Palette"
            subtitle="Exact hex tokens from aesthetic_accessory_design_system.md and all 49 Stitch exports."
          />
          <div className="grid grid-cols-2 gap-gutter-md sm:grid-cols-4">
            {SWATCHES.map((swatch) => (
              <div
                key={swatch.hex}
                className="overflow-hidden rounded-lg border border-outline-variant bg-surface-bright"
              >
                <div className="h-20 w-full" style={{ backgroundColor: swatch.hex }} />
                <div className="p-gutter-sm">
                  <p className="font-title text-label-lg text-on-surface">{swatch.name}</p>
                  <p className="font-mono text-label-md text-on-surface-variant">{swatch.hex}</p>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </SectionWrapper>

      {/* Typography */}
      <SectionWrapper surface="bright" spacing="sm" bordered>
        <Container className="space-y-gutter-md">
          <SectionHeading
            eyebrow="Typography"
            title="Type Scale"
            subtitle="Playfair Display for editorial serif headings, Poppins for UI/body, Source Code Pro for BDT prices & codes."
          />
          <div className="space-y-gutter-md rounded-xl border border-outline-variant bg-surface p-gutter-lg">
            <p className="font-headline text-display-lg-mobile text-on-surface lg:text-display-lg">
              Add a Little Beauty to Every Moment.
            </p>
            <p className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
              Shop by Category — Section Heading
            </p>
            <p className="font-headline text-headline-sm text-on-surface">
              Subheading — ছোটদের হাসি, বড়দের আস্থা।
            </p>
            <p className="max-w-prose font-body text-body-lg text-on-surface-variant">
              Body Large: Curated everyday accessories for women and joyful little moments for kids.
            </p>
            <p className="font-mono text-mono-md text-primary tabular-nums">
              Mono Price / Order Code: ৳1,250 · AA-20261225-00001
            </p>
          </div>
        </Container>
      </SectionWrapper>

      {/* Basic UI Controls */}
      <SectionWrapper surface="default" spacing="sm">
        <Container className="space-y-gutter-xl">
          <SectionHeading eyebrow="Primitives" title="Buttons, Badges & Form Controls" />

          <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-2">
            <div className="space-y-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
              <h3 className="font-title text-title-md text-on-surface">Buttons & Badges</h3>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <Button>Shop Women</Button>
                <Button variant="secondary">Shop Kids</Button>
                <Button variant="soft">Add to Cart</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="destructive">Delete</Button>
                <Button variant="link">Text Link</Button>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <IconButton aria-label="Information" variant="outline">
                      <Info className="h-4 w-4" strokeWidth={1.5} />
                    </IconButton>
                  </TooltipTrigger>
                  <TooltipContent>Tooltip preview</TooltipContent>
                </Tooltip>
                <Spinner size="sm" />
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <Badge>Default</Badge>
                <Badge variant="primary">Best Seller</Badge>
                <Badge variant="status">New Arrival</Badge>
                <Badge variant="sale">Sale</Badge>
                <Badge variant="success">In Stock</Badge>
                <Badge variant="warning">Low Stock</Badge>
                <Badge variant="error">Out of Stock</Badge>
                <Badge variant="numeric">3</Badge>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
                <QuantitySelector value={qty} onChange={setQty} />

                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      Open Modal
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Quick View Preview</DialogTitle>
                      <DialogDescription>
                        Accessible Radix dialog matching Stitch rounded-xl surface tokens.
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <Button variant="secondary">Close</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                <Drawer>
                  <DrawerTrigger asChild>
                    <Button variant="outline" size="sm">
                      Open Drawer
                    </Button>
                  </DrawerTrigger>
                  <DrawerContent side="right">
                    <DrawerHeader>
                      <DrawerTitle>Slide Drawer</DrawerTitle>
                      <DrawerDescription>Mobile filter / bag drawer primitive.</DrawerDescription>
                    </DrawerHeader>
                  </DrawerContent>
                </Drawer>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <IconButton aria-label="More options" variant="outline">
                      <MoreHorizontal className="h-4 w-4" strokeWidth={1.5} />
                    </IconButton>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem>View Details</DropdownMenuItem>
                    <DropdownMenuItem>Add to Wishlist</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            <div className="space-y-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
              <h3 className="font-title text-title-md text-on-surface">Inputs & Selection</h3>
              <SearchBar placeholder="Search necklaces, earrings, kids hair clips…" />
              <div className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2">
                <div className="space-y-gutter-xs">
                  <Label htmlFor="ds-name">Full Name</Label>
                  <Input id="ds-name" placeholder="Enter your name" />
                </div>
                <div className="space-y-gutter-xs">
                  <Label htmlFor="ds-email">Email</Label>
                  <Input id="ds-email" type="email" placeholder="you@example.com" />
                </div>
              </div>
              <div className="space-y-gutter-xs">
                <Label htmlFor="ds-note">Order Note</Label>
                <Textarea id="ds-note" placeholder="Gift wrap message…" />
              </div>
              <div className="flex flex-wrap items-center gap-gutter-lg">
                <div className="flex items-center gap-gutter-sm">
                  <Checkbox id="ds-terms" defaultChecked />
                  <Label htmlFor="ds-terms">Remember me</Label>
                </div>
                <RadioGroup
                  value={delivery}
                  onValueChange={setDelivery}
                  className="flex items-center gap-gutter-md"
                >
                  <div className="flex items-center gap-gutter-xs">
                    <RadioGroupItem id="ds-dhaka" value="dhaka" />
                    <Label htmlFor="ds-dhaka">Inside Dhaka</Label>
                  </div>
                  <div className="flex items-center gap-gutter-xs">
                    <RadioGroupItem id="ds-outside" value="outside" />
                    <Label htmlFor="ds-outside">Outside Dhaka</Label>
                  </div>
                </RadioGroup>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-2">
            <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
              <Tabs defaultValue="details">
                <TabsList>
                  <TabsTrigger value="details">Details</TabsTrigger>
                  <TabsTrigger value="care">Care Guide</TabsTrigger>
                  <TabsTrigger value="shipping">Shipping</TabsTrigger>
                </TabsList>
                <TabsContent value="details">
                  <p className="font-body text-body-md text-on-surface-variant">
                    Rose-gold tone finish with lightweight everyday comfort.
                  </p>
                </TabsContent>
                <TabsContent value="care">
                  <p className="font-body text-body-md text-on-surface-variant">
                    Keep dry and store inside your blush keepsake pouch after wear.
                  </p>
                </TabsContent>
                <TabsContent value="shipping">
                  <p className="font-body text-body-md text-on-surface-variant">
                    1–2 business days inside Dhaka, 3–5 days nationwide.
                  </p>
                </TabsContent>
              </Tabs>
            </div>

            <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
              <Accordion type="single" collapsible defaultValue="item-1">
                <AccordionItem value="item-1">
                  <AccordionTrigger>Which payment methods are supported?</AccordionTrigger>
                  <AccordionContent>
                    Cash on Delivery, SSLCOMMERZ, and manual bKash / Nagad verification.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-2">
                  <AccordionTrigger>Are kids accessories safe for sensitive hair?</AccordionTrigger>
                  <AccordionContent>
                    Yes—soft satin and snag-free clip designs crafted for delicate hair.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>
          </div>
        </Container>
      </SectionWrapper>

      {/* E-commerce Components */}
      <SectionWrapper surface="tinted" spacing="sm" bordered>
        <Container className="space-y-gutter-xl">
          <SectionHeading
            eyebrow="E-commerce"
            title="Categories, Products & Listing Controls"
            action={<SortDropdown value={sort} onChange={setSort} />}
          />

          <CategoryGrid columns={4}>
            <CategoryCard title="Necklaces" to={ROUTES.women} />
            <CategoryCard title="Earrings" to={ROUTES.women} />
            <CategoryCard title="Hair Clips" to={ROUTES.kids} />
            <CategoryCard title="Gift Sets" to={ROUTES.offers} />
          </CategoryGrid>

          <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12">
            <div className="lg:col-span-3">
              <FilterSidebar
                categories={SAMPLE_CATEGORIES}
                selectedCategories={selectedCats}
                onToggleCategory={(val) => toggleItem(selectedCats, val, setSelectedCats)}
                colors={SAMPLE_COLORS}
                selectedColors={selectedColors}
                onToggleColor={(val) => toggleItem(selectedColors, val, setSelectedColors)}
                priceRange={priceRange}
                onPriceRangeChange={setPriceRange}
                onClearAll={() => {
                  setSelectedCats([]);
                  setSelectedColors([]);
                  setPriceRange([0, 5000]);
                }}
              />
            </div>

            <div className="space-y-gutter-lg lg:col-span-9">
              <div className="grid grid-cols-2 items-stretch gap-gutter-sm sm:gap-gutter-md xl:grid-cols-4">
                {SAMPLE_PRODUCTS.map((product) => (
                  <ProductCard
                    key={product.id}
                    title={product.title}
                    price={product.price}
                    compareAtPrice={product.compareAtPrice}
                    badge={product.badge}
                    rating={product.rating}
                    reviewCount={product.reviewCount}
                    inStock={product.inStock ?? true}
                    isWishlisted={Boolean(wishlisted[product.id])}
                    onToggleWishlist={() =>
                      setWishlisted((prev) => ({ ...prev, [product.id]: !prev[product.id] }))
                    }
                  />
                ))}
              </div>
              <Pagination currentPage={page} totalPages={5} onPageChange={setPage} />
            </div>
          </div>
        </Container>
      </SectionWrapper>

      {/* States */}
      <SectionWrapper surface="default" spacing="sm">
        <Container className="space-y-gutter-lg">
          <SectionHeading eyebrow="Feedback" title="Empty, Error & Loading States" />
          <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2">
            <EmptyState
              icon={<Sparkles className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />}
              title="Your Wishlist is Empty"
              description="Save your favorite necklaces, earrings, and kids bows to revisit anytime."
              action={<Button variant="secondary">Explore Collection</Button>}
            />
            <ErrorState onRetry={() => undefined} />
          </div>
          <LoadingState variant="grid" count={4} label="Loading sample skeleton grid" />
        </Container>
      </SectionWrapper>
    </>
  );
}
