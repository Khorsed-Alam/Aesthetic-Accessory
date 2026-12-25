import { useEffect, useMemo, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  CheckCircle2,
  CreditCard,
  Loader2,
  MapPin,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Tag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingState } from '@/components/common/LoadingState';
import { Container } from '@/components/layout/Container';
import { SectionWrapper } from '@/components/layout/SectionWrapper';
import { ProductImage } from '@/components/product/ProductImage';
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
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { BANGLADESH_DIVISIONS, getDistrictsForDivision } from '@/data/bangladesh';
import { useAuth } from '@/hooks/useAuth';
import { orderConfirmationPath, ROUTES } from '@/lib/constants';
import { cn, formatPrice } from '@/lib/utils';
import { checkoutAddressSchema, type CheckoutAddressValues } from '@/schemas/checkout.schema';
import {
  createAddress,
  deleteAddress,
  fetchAddresses,
  setDefaultAddress,
  type AddressRow,
} from '@/services/account.service';
import {
  fetchActivePaymentMethods,
  fetchCheckoutShippingZones,
  fetchShippingMethods,
  isExpressEligible,
  mapCheckoutError,
  matchShippingZoneByDistrict,
  placeOrder,
  previewShippingFee,
  validateCouponCode,
  type CouponValidationResult,
  type PaymentMethodCode,
} from '@/services/checkout.service';
import { initiateAamarpayPayment } from '@/services/payments/aamarpay.service';
import { initiateBkashPayment } from '@/services/payments/bkash.service';
import { initiateNagadPayment } from '@/services/payments/nagad.service';
import { GATEWAY_META, isOnlineGatewayCode } from '@/services/payments/payment.service';
import { initiateSslcommerzPayment } from '@/services/payments/sslcommerz.service';
import { selectCartCount, selectCartSavings, selectCartSubtotal, useCartStore } from '@/stores';

function makeIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `aa-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Two-step live Checkout page reproducing Stitch `checkout_step_1_information`
 * and `checkout_step_2_delivery_payment` with atomic server-side order creation.
 */
export function CheckoutPage() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const userId = user?.id ?? '';

  const items = useCartStore((s) => s.items);
  const mode = useCartStore((s) => s.mode);
  const isSyncing = useCartStore((s) => s.isSyncing);
  const refreshServerCart = useCartStore((s) => s.refreshServerCart);
  const itemCount = useCartStore(selectCartCount);
  const subtotal = useCartStore(selectCartSubtotal);
  const itemSavings = useCartStore(selectCartSavings);

  const [step, setStep] = useState<1 | 2>(1);
  const [addressModeOverride, setAddressModeOverride] = useState<'saved' | 'new' | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AddressRow | null>(null);
  const [shippingMethodCode, setShippingMethodCode] = useState<string>('standard');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodCode>('cod');
  const [customerNote, setCustomerNote] = useState('');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidationResult | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [couponFeedback, setCouponFeedback] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [gatewayNotice, setGatewayNotice] = useState<{
    orderId: string;
    orderNumber: string;
    transactionId?: string;
    gateway: string;
    message: string;
    missingEnv?: string[];
  } | null>(null);
  const [isPlacing, setIsPlacing] = useState(false);
  const [placingLabel, setPlacingLabel] = useState('Placing Order…');
  const submittingRef = useRef(false);
  const idempotencyKeyRef = useRef<string>(makeIdempotencyKey());

  const addressesQuery = useQuery({
    queryKey: ['account', 'addresses', userId],
    queryFn: () => fetchAddresses(userId),
    enabled: Boolean(userId),
  });

  const zonesQuery = useQuery({
    queryKey: ['checkout', 'shipping_zones'],
    queryFn: fetchCheckoutShippingZones,
    staleTime: 1000 * 60 * 10,
  });

  const methodsQuery = useQuery({
    queryKey: ['checkout', 'shipping_methods'],
    queryFn: fetchShippingMethods,
    staleTime: 1000 * 60 * 10,
  });

  const paymentMethodsQuery = useQuery({
    queryKey: ['checkout', 'payment_methods'],
    queryFn: fetchActivePaymentMethods,
    staleTime: 1000 * 60 * 10,
  });

  const {
    register,
    control,
    setValue,
    trigger,
    getValues,
    formState: { errors },
  } = useForm<CheckoutAddressValues>({
    resolver: zodResolver(checkoutAddressSchema),
    defaultValues: {
      fullName: profile?.full_name ?? '',
      phone: profile?.phone ?? '',
      email: user?.email ?? '',
      division: 'Dhaka',
      district: 'Dhaka',
      city: '',
      area: '',
      addressLine: '',
      postalCode: '',
      addressType: 'home',
      deliveryInstructions: '',
      saveAddress: true,
    },
  });

  const savedAddresses = useMemo(() => addressesQuery.data ?? [], [addressesQuery.data]);
  const zones = useMemo(() => zonesQuery.data ?? [], [zonesQuery.data]);
  const shippingMethods = useMemo(() => methodsQuery.data ?? [], [methodsQuery.data]);
  const paymentMethods = useMemo(() => paymentMethodsQuery.data ?? [], [paymentMethodsQuery.data]);

  // Refresh server cart once on entry (only after auth sync completes)
  useEffect(() => {
    if (mode === 'authenticated' && !isSyncing) {
      void refreshServerCart();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // Derive effective address mode without cascading setState effects
  const addressMode: 'saved' | 'new' =
    addressModeOverride ?? (savedAddresses.length > 0 ? 'saved' : 'new');
  const effectiveSelectedAddressId =
    selectedAddressId ??
    (savedAddresses.find((a) => a.is_default) ?? savedAddresses[0])?.id ??
    null;

  const formDivision = useWatch({ control, name: 'division' }) || 'Dhaka';
  const formDistrict = useWatch({ control, name: 'district' }) || 'Dhaka';
  const saveAddressChecked = useWatch({ control, name: 'saveAddress' }) ?? true;
  const deliveryInstructionsVal = useWatch({ control, name: 'deliveryInstructions' }) ?? '';
  const formEmailVal = useWatch({ control, name: 'email' }) ?? '';

  const districtOptions = getDistrictsForDivision(formDivision);
  const activeSavedAddress = useMemo(
    () =>
      addressMode === 'saved'
        ? (savedAddresses.find((a) => a.id === effectiveSelectedAddressId) ??
          savedAddresses[0] ??
          null)
        : null,
    [addressMode, savedAddresses, effectiveSelectedAddressId]
  );

  const effectiveDistrict = activeSavedAddress ? activeSavedAddress.district : formDistrict;
  const matchedZone = useMemo(
    () => matchShippingZoneByDistrict(zones, effectiveDistrict),
    [zones, effectiveDistrict]
  );
  const expressAllowed = isExpressEligible(matchedZone);
  const effectiveShippingMethodCode =
    shippingMethodCode === 'express' && !expressAllowed ? 'standard' : shippingMethodCode;

  const activeShippingMethod =
    shippingMethods.find((m) => m.code === effectiveShippingMethodCode) ??
    shippingMethods[0] ??
    null;

  const shippingFee = previewShippingFee(matchedZone, activeShippingMethod, subtotal);
  const couponDiscount = appliedCoupon?.valid ? (appliedCoupon.discountAmount ?? 0) : 0;
  const finalTotal = Math.max(0, Math.round((subtotal - couponDiscount + shippingFee) * 100) / 100);
  const hasBlockingItems = items.some((i) => i.isUnavailable || i.availability === 'out_of_stock');

  // Re-validate applied coupon when subtotal changes
  useEffect(() => {
    if (!appliedCoupon?.code || mode !== 'authenticated' || subtotal <= 0) return;
    let active = true;
    void validateCouponCode(appliedCoupon.code)
      .then((res) => {
        if (!active) return;
        if (res.valid) {
          setAppliedCoupon(res);
        } else {
          setAppliedCoupon(null);
          setCouponFeedback({
            kind: 'err',
            text: res.errorMessage ?? 'Coupon is no longer eligible for this bag.',
          });
        }
      })
      .catch(() => {
        // leave current state; server always re-checks at place_order
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal, mode]);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim();
    if (!code) {
      setCouponFeedback({ kind: 'err', text: 'Enter a coupon code first.' });
      return;
    }
    setCouponBusy(true);
    setCouponFeedback(null);
    try {
      const res = await validateCouponCode(code);
      if (res.valid) {
        setAppliedCoupon(res);
        setCouponInput(res.code ?? code.toUpperCase());
        setCouponFeedback({
          kind: 'ok',
          text: `Code ${res.code} applied (−${formatPrice(res.discountAmount ?? 0)}).`,
        });
      } else {
        setAppliedCoupon(null);
        setCouponFeedback({
          kind: 'err',
          text: res.errorMessage ?? 'Coupon could not be applied.',
        });
      }
    } catch (err) {
      setCouponFeedback({ kind: 'err', text: mapCheckoutError(err) });
    } finally {
      setCouponBusy(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponFeedback(null);
  };

  const handleSetDefault = async (addressId: string) => {
    if (!userId) return;
    try {
      await setDefaultAddress(userId, addressId);
      await queryClient.invalidateQueries({ queryKey: ['account', 'addresses', userId] });
      setSelectedAddressId(addressId);
    } catch (err) {
      setSubmitError(mapCheckoutError(err));
    }
  };

  const handleDeleteSavedAddress = async () => {
    if (!userId || !deleteTarget) return;
    try {
      await deleteAddress(userId, deleteTarget.id);
      await queryClient.invalidateQueries({ queryKey: ['account', 'addresses', userId] });
      if (selectedAddressId === deleteTarget.id) {
        setSelectedAddressId(null);
        setAddressModeOverride('new');
      }
      setDeleteTarget(null);
    } catch (err) {
      setSubmitError(mapCheckoutError(err));
    }
  };

  const handleContinueToStep2 = async () => {
    setSubmitError(null);
    if (addressMode === 'saved') {
      if (!activeSavedAddress) {
        setSubmitError('Please select a saved delivery address or add a new one.');
        return;
      }
      setStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const valid = await trigger();
    if (!valid) {
      setSubmitError('Please review the highlighted delivery address fields.');
      return;
    }
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePlaceOrder = async () => {
    if (submittingRef.current || isPlacing) return;
    setSubmitError(null);
    setGatewayNotice(null);

    if (hasBlockingItems || items.length === 0) {
      setSubmitError('Please resolve unavailable items in your bag before placing your order.');
      return;
    }
    if (!matchedZone) {
      setSubmitError('Delivery is currently unavailable for the selected district.');
      return;
    }
    if (paymentMethod !== 'cod' && !isOnlineGatewayCode(paymentMethod)) {
      setSubmitError('Selected payment method is not currently available.');
      return;
    }

    submittingRef.current = true;
    setIsPlacing(true);
    setPlacingLabel(
      paymentMethod === 'cod'
        ? 'Placing Order…'
        : `Connecting to ${GATEWAY_META[paymentMethod].shortLabel} Sandbox…`
    );
    try {
      const formVals = getValues();
      let resolvedAddressId: string | null = null;

      if (addressMode === 'saved' && activeSavedAddress) {
        resolvedAddressId = activeSavedAddress.id;
      } else if (formVals.saveAddress && userId) {
        try {
          const saved = await createAddress(userId, {
            full_name: formVals.fullName,
            phone: formVals.phone,
            division: formVals.division,
            district: formVals.district,
            city: formVals.city,
            area: formVals.area.trim() || null,
            address_line: formVals.addressLine,
            postal_code: formVals.postalCode.trim() || null,
            address_type: formVals.addressType,
            is_default: savedAddresses.length === 0,
          });
          resolvedAddressId = saved.id;
          await queryClient.invalidateQueries({ queryKey: ['account', 'addresses', userId] });
        } catch {
          // Non-fatal: still place order with inline address snapshot
        }
      }

      const result = await placeOrder({
        idempotencyKey: idempotencyKeyRef.current,
        addressId: resolvedAddressId,
        shippingFullName: resolvedAddressId ? undefined : formVals.fullName,
        shippingPhone: resolvedAddressId ? undefined : formVals.phone,
        shippingEmail: formEmailVal.trim() || user?.email || undefined,
        shippingDivision: resolvedAddressId ? undefined : formVals.division,
        shippingDistrict: resolvedAddressId ? undefined : formVals.district,
        shippingCity: resolvedAddressId ? undefined : formVals.city,
        shippingArea: resolvedAddressId ? undefined : formVals.area.trim() || undefined,
        shippingAddressLine: resolvedAddressId ? undefined : formVals.addressLine,
        shippingPostalCode: resolvedAddressId ? undefined : formVals.postalCode.trim() || undefined,
        deliveryInstructions: deliveryInstructionsVal.trim() || undefined,
        shippingMethodCode: effectiveShippingMethodCode,
        paymentMethod,
        couponCode: appliedCoupon?.valid ? appliedCoupon.code : null,
        customerNote: customerNote.trim() || null,
      });

      if (paymentMethod === 'cod') {
        await Promise.all([
          refreshServerCart(),
          queryClient.invalidateQueries({ queryKey: ['account', 'orders', userId] }),
        ]);
        navigate(orderConfirmationPath(result.orderId), { replace: true });
        return;
      }

      // Online gateway payment flow (cart remains intact until verified 'paid')
      const gwOutcome =
        paymentMethod === 'sslcommerz'
          ? await initiateSslcommerzPayment(result.orderId, idempotencyKeyRef.current)
          : paymentMethod === 'bkash'
            ? await initiateBkashPayment(result.orderId, idempotencyKeyRef.current)
            : paymentMethod === 'nagad'
              ? await initiateNagadPayment(result.orderId, idempotencyKeyRef.current)
              : await initiateAamarpayPayment(result.orderId, idempotencyKeyRef.current);

      await queryClient.invalidateQueries({ queryKey: ['account', 'orders', userId] });

      if (gwOutcome.ok && gwOutcome.redirectUrl) {
        window.location.assign(gwOutcome.redirectUrl);
        return;
      }

      setGatewayNotice({
        orderId: result.orderId,
        orderNumber: result.orderNumber,
        transactionId: gwOutcome.ok ? gwOutcome.transactionId : gwOutcome.transactionId,
        gateway: GATEWAY_META[paymentMethod].shortLabel,
        message: gwOutcome.ok ? 'Redirect URL unavailable.' : gwOutcome.message,
        missingEnv: gwOutcome.ok ? undefined : gwOutcome.missingEnv,
      });
      window.scrollTo({ top: 0, behavior: 'auto' });
    } catch (err) {
      setSubmitError(mapCheckoutError(err));
    } finally {
      submittingRef.current = false;
      setIsPlacing(false);
    }
  };

  if (isSyncing && items.length === 0) {
    return (
      <SectionWrapper surface="default" spacing="lg">
        <Container>
          <LoadingState label="Preparing your checkout and verifying live stock…" />
        </Container>
      </SectionWrapper>
    );
  }

  if (items.length === 0) {
    return (
      <SectionWrapper surface="default" spacing="lg">
        <Container>
          <EmptyState
            icon={<ShoppingBag className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />}
            title="Your Shopping Bag Is Empty"
            description="Add at least one accessory to your bag before proceeding to checkout."
            action={
              <Button asChild size="lg">
                <Link to={ROUTES.products}>Browse Accessories</Link>
              </Button>
            }
          />
        </Container>
      </SectionWrapper>
    );
  }

  return (
    <>
      {/* Stitch Checkout Header & 3-Step Indicator */}
      <section className="border-b border-outline-variant bg-surface-container-low">
        <Container className="flex flex-col gap-gutter-lg py-gutter-xl">
          <div className="flex flex-col justify-between gap-gutter-md sm:flex-row sm:items-center">
            <div className="flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
                {step === 1 ? 'Checkout' : 'Delivery & Payment'}
              </h1>
              <p className="font-body text-body-md text-secondary">
                {step === 1
                  ? 'Enter your delivery details so we can pack your accessories with care.'
                  : 'Choose your delivery speed, confirm your order, and select your preferred payment method.'}
              </p>
            </div>
            <Link
              to={step === 1 ? ROUTES.cart : ROUTES.checkout}
              onClick={(e) => {
                if (step === 2) {
                  e.preventDefault();
                  setStep(1);
                }
              }}
              className="inline-flex shrink-0 items-center gap-gutter-xs font-label text-label-lg text-primary hover:text-secondary"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>{step === 1 ? 'Back to Shopping Bag' : 'Back to Information'}</span>
            </Link>
          </div>

          <nav
            aria-label="Checkout progress"
            className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md"
          >
            <ol className="grid grid-cols-1 items-center gap-gutter-md sm:grid-cols-3">
              <li
                aria-current={step === 1 ? 'step' : undefined}
                className="flex items-center gap-3"
              >
                <span
                  className={cn(
                    'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-mono-md tabular-nums',
                    step === 1 ? 'bg-primary text-on-primary' : 'bg-success text-on-success'
                  )}
                >
                  {step === 1 ? '1' : <Check className="h-4 w-4" strokeWidth={2} />}
                </span>
                <div className="min-w-0">
                  <span
                    className={cn(
                      'block font-label text-label-sm',
                      step === 1 ? 'text-primary' : 'text-success'
                    )}
                  >
                    {step === 1 ? 'Step 1' : 'Completed'}
                  </span>
                  <span className="block font-title text-title-md text-on-surface">
                    Information
                  </span>
                </div>
              </li>

              <li
                aria-current={step === 2 ? 'step' : undefined}
                className="flex items-center gap-3"
              >
                <span
                  className={cn(
                    'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-mono-md tabular-nums',
                    step === 2
                      ? 'bg-primary text-on-primary'
                      : 'border border-outline-variant bg-surface-container-low text-on-surface-variant'
                  )}
                >
                  2
                </span>
                <div className="min-w-0">
                  <span
                    className={cn(
                      'block font-label text-label-sm',
                      step === 2 ? 'text-primary' : 'text-on-surface-variant'
                    )}
                  >
                    Step 2
                  </span>
                  <span className="block font-title text-title-md text-on-surface">
                    Delivery &amp; Payment
                  </span>
                </div>
              </li>

              <li className="flex items-center gap-3">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface-container-low font-mono text-mono-md text-on-surface-variant tabular-nums">
                  3
                </span>
                <div className="min-w-0">
                  <span className="block font-label text-label-sm text-on-surface-variant">
                    Step 3
                  </span>
                  <span className="block font-title text-title-md text-on-surface">
                    Confirmation
                  </span>
                </div>
              </li>
            </ol>
          </nav>
        </Container>
      </section>

      <SectionWrapper surface="default" spacing="lg">
        <Container>
          {hasBlockingItems && (
            <div
              role="alert"
              className="mb-gutter-lg flex flex-wrap items-center justify-between gap-gutter-sm rounded-xl border border-error/30 bg-error-container px-gutter-md py-gutter-sm text-on-error-container"
            >
              <div className="flex items-center gap-gutter-xs font-label text-label-md">
                <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>
                  One or more items in your bag are out of stock or unavailable. Update your bag
                  before ordering.
                </span>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link to={ROUTES.cart}>Review Bag</Link>
              </Button>
            </div>
          )}

          {submitError && (
            <div
              role="alert"
              className="mb-gutter-lg flex items-start gap-gutter-sm rounded-xl border border-error/30 bg-error-container px-gutter-md py-gutter-sm font-label text-label-md text-on-error-container"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{submitError}</span>
            </div>
          )}

          {gatewayNotice && (
            <div
              role="status"
              className="mb-gutter-lg flex flex-col gap-gutter-sm rounded-xl border border-warning/40 bg-warning-container p-gutter-md text-warning"
            >
              <div className="flex items-start gap-gutter-xs">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.75} />
                <div className="space-y-1">
                  <p className="font-title text-title-md">
                    Order #{gatewayNotice.orderNumber} Saved — {gatewayNotice.gateway} Sandbox Not
                    Configured Yet
                  </p>
                  <p className="font-body text-body-md text-on-surface">
                    {gatewayNotice.message} Your order was saved as Pending and your shopping bag
                    was preserved — no payment has been charged.
                  </p>
                  {gatewayNotice.transactionId && (
                    <p className="font-mono text-label-sm text-on-surface-variant">
                      Attempt ref: {gatewayNotice.transactionId}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-gutter-sm">
                <Button asChild size="sm">
                  <Link
                    to={`${ROUTES.paymentPending}?order_id=${gatewayNotice.orderId}${
                      gatewayNotice.transactionId
                        ? `&tran_id=${encodeURIComponent(gatewayNotice.transactionId)}`
                        : ''
                    }`}
                  >
                    View Payment Status
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link to={`/account/orders/${gatewayNotice.orderId}`}>View Order Details</Link>
                </Button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
            {/* LEFT COLUMN: STEP 1 OR STEP 2 */}
            <div className="flex flex-col gap-gutter-lg lg:col-span-7">
              {step === 1 ? (
                <>
                  {/* Saved Addresses */}
                  {savedAddresses.length > 0 && (
                    <div className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
                      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                        <div className="flex items-center gap-gutter-xs">
                          <MapPin
                            className="h-5 w-5 text-primary"
                            strokeWidth={1.5}
                            aria-hidden="true"
                          />
                          <h2 className="font-headline text-headline-sm text-on-surface">
                            Saved Addresses
                          </h2>
                        </div>
                        <Button
                          type="button"
                          variant={addressMode === 'new' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() =>
                            setAddressModeOverride(addressMode === 'new' ? 'saved' : 'new')
                          }
                        >
                          <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                          <span>
                            {addressMode === 'new' ? 'Use Saved Address' : 'Deliver Elsewhere'}
                          </span>
                        </Button>
                      </div>

                      {addressMode === 'saved' && (
                        <div className="grid grid-cols-1 gap-gutter-sm">
                          {savedAddresses.map((addr) => {
                            const selected = activeSavedAddress?.id === addr.id;
                            return (
                              <div
                                key={addr.id}
                                onClick={() => setSelectedAddressId(addr.id)}
                                role="radio"
                                tabIndex={0}
                                aria-checked={selected}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    setSelectedAddressId(addr.id);
                                  }
                                }}
                                className={cn(
                                  'flex flex-col gap-gutter-xs rounded-xl border p-gutter-md transition-colors cursor-pointer',
                                  selected
                                    ? 'border-primary bg-surface-container-low/60 ring-1 ring-primary'
                                    : 'border-outline-variant bg-surface hover:border-primary/60'
                                )}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-title text-title-md text-on-surface">
                                      {addr.full_name}
                                    </span>
                                    <Badge variant="outline" className="capitalize">
                                      {addr.address_type}
                                    </Badge>
                                    {addr.is_default && <Badge variant="primary">Default</Badge>}
                                  </div>
                                  <span className="font-mono text-label-md text-on-surface-variant">
                                    {addr.phone}
                                  </span>
                                </div>
                                <p className="font-body text-body-md text-on-surface-variant">
                                  {addr.address_line}
                                  {addr.area ? `, ${addr.area}` : ''}, {addr.city}, {addr.district}
                                  {addr.division ? `, ${addr.division}` : ''}
                                  {addr.postal_code ? ` - ${addr.postal_code}` : ''}
                                </p>
                                <div
                                  className="mt-1 flex flex-wrap items-center gap-gutter-sm border-t border-outline-variant/60 pt-gutter-xs"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {!addr.is_default && (
                                    <button
                                      type="button"
                                      onClick={() => void handleSetDefault(addr.id)}
                                      className="font-label text-label-sm text-primary hover:underline cursor-pointer"
                                    >
                                      Set as Default
                                    </button>
                                  )}
                                  <Link
                                    to={ROUTES.accountAddresses}
                                    className="font-label text-label-sm text-on-surface-variant hover:text-primary"
                                  >
                                    Edit in Address Book
                                  </Link>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTarget(addr)}
                                    className="ml-auto inline-flex items-center gap-1 font-label text-label-sm text-error hover:underline cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                                    <span>Delete</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Inline New Address Form */}
                  {addressMode === 'new' && (
                    <div className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Shipping Information
                      </h2>

                      <div className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2">
                        <div className="flex flex-col gap-gutter-xs">
                          <Label htmlFor="co-name">Recipient Full Name *</Label>
                          <Input
                            id="co-name"
                            placeholder="e.g. Nusrat Jahan"
                            aria-invalid={Boolean(errors.fullName)}
                            {...register('fullName')}
                          />
                          {errors.fullName && (
                            <p className="font-label text-label-sm text-error">
                              {errors.fullName.message}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-col gap-gutter-xs">
                          <Label htmlFor="co-phone">Mobile Number (Bangladesh) *</Label>
                          <Input
                            id="co-phone"
                            type="tel"
                            placeholder="01712-345678"
                            aria-invalid={Boolean(errors.phone)}
                            {...register('phone')}
                          />
                          {errors.phone && (
                            <p className="font-label text-label-sm text-error">
                              {errors.phone.message}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col gap-gutter-xs">
                        <Label htmlFor="co-email">Email Address (for order updates)</Label>
                        <Input
                          id="co-email"
                          type="email"
                          placeholder="you@example.com"
                          aria-invalid={Boolean(errors.email)}
                          {...register('email')}
                        />
                        {errors.email && (
                          <p className="font-label text-label-sm text-error">
                            {errors.email.message}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2">
                        <div className="flex flex-col gap-gutter-xs">
                          <Label htmlFor="co-division">Division *</Label>
                          <select
                            id="co-division"
                            className="h-10 w-full rounded-lg border border-outline-variant bg-surface px-gutter-md font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                            {...register('division', {
                              onChange: (e) => {
                                const nextDiv = String(e.target.value);
                                const nextDistricts = getDistrictsForDivision(nextDiv);
                                if (nextDistricts.length > 0) {
                                  setValue('district', nextDistricts[0], { shouldValidate: true });
                                }
                              },
                            })}
                          >
                            {BANGLADESH_DIVISIONS.map((div) => (
                              <option key={div.name} value={div.name}>
                                {div.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="flex flex-col gap-gutter-xs">
                          <Label htmlFor="co-district">District *</Label>
                          <select
                            id="co-district"
                            className="h-10 w-full rounded-lg border border-outline-variant bg-surface px-gutter-md font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                            {...register('district')}
                          >
                            {districtOptions.map((dist) => (
                              <option key={dist} value={dist}>
                                {dist}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-3">
                        <div className="flex flex-col gap-gutter-xs">
                          <Label htmlFor="co-city">City / Upazila *</Label>
                          <Input
                            id="co-city"
                            placeholder="e.g. Dhaka South"
                            aria-invalid={Boolean(errors.city)}
                            {...register('city')}
                          />
                          {errors.city && (
                            <p className="font-label text-label-sm text-error">
                              {errors.city.message}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-col gap-gutter-xs">
                          <Label htmlFor="co-area">Area / Thana</Label>
                          <Input id="co-area" placeholder="e.g. Dhanmondi" {...register('area')} />
                        </div>
                        <div className="flex flex-col gap-gutter-xs">
                          <Label htmlFor="co-postal">Postal Code</Label>
                          <Input
                            id="co-postal"
                            placeholder="1205"
                            aria-invalid={Boolean(errors.postalCode)}
                            {...register('postalCode')}
                          />
                          {errors.postalCode && (
                            <p className="font-label text-label-sm text-error">
                              {errors.postalCode.message}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col gap-gutter-xs">
                        <Label htmlFor="co-address">House, Road &amp; Landmark *</Label>
                        <Textarea
                          id="co-address"
                          rows={2}
                          placeholder="House 12, Road 5, Flat 4B, near..."
                          aria-invalid={Boolean(errors.addressLine)}
                          {...register('addressLine')}
                        />
                        {errors.addressLine && (
                          <p className="font-label text-label-sm text-error">
                            {errors.addressLine.message}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-xs">
                        <div className="flex items-center gap-gutter-sm">
                          <Label htmlFor="co-addr-type">Label:</Label>
                          <select
                            id="co-addr-type"
                            className="h-9 rounded-full border border-outline-variant bg-surface px-gutter-md font-label text-label-md text-on-surface"
                            {...register('addressType')}
                          >
                            <option value="home">Home</option>
                            <option value="office">Office</option>
                            <option value="other">Other</option>
                          </select>
                        </div>
                        <div className="flex items-center gap-2">
                          <Checkbox
                            id="co-save-addr"
                            checked={saveAddressChecked}
                            onCheckedChange={(checked) => setValue('saveAddress', Boolean(checked))}
                          />
                          <Label htmlFor="co-save-addr" className="cursor-pointer font-body">
                            Save this address to my account
                          </Label>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Delivery Instructions & Contact Email */}
                  <div className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
                    <Label htmlFor="co-instructions">Delivery Instructions (Optional)</Label>
                    <Textarea
                      id="co-instructions"
                      rows={2}
                      placeholder="Call before arrival, preferred delivery time, gate code..."
                      {...register('deliveryInstructions')}
                    />
                    {matchedZone && (
                      <p className="inline-flex items-center gap-1.5 font-label text-label-md text-secondary">
                        <Truck className="h-4 w-4 text-primary" strokeWidth={1.5} />
                        <span>
                          Matched Zone: <strong>{matchedZone.zoneName}</strong> (
                          {formatPrice(matchedZone.deliveryFee)} standard
                          {matchedZone.freeShippingThreshold
                            ? `, Free over ${formatPrice(matchedZone.freeShippingThreshold)}`
                            : ''}
                          )
                        </span>
                      </p>
                    )}
                  </div>

                  <Button
                    type="button"
                    size="lg"
                    disabled={hasBlockingItems || isSyncing}
                    onClick={() => void handleContinueToStep2()}
                    className="w-full sm:w-auto sm:self-end"
                  >
                    <span>{isSyncing ? 'Syncing Bag…' : 'Continue to Delivery & Payment'}</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                </>
              ) : (
                <>
                  {/* Step 2: Address Review */}
                  <div className="flex flex-col gap-gutter-xs rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Delivering To
                      </h2>
                      <Button type="button" variant="ghost" size="sm" onClick={() => setStep(1)}>
                        Change
                      </Button>
                    </div>
                    {activeSavedAddress ? (
                      <div className="font-body text-body-md text-on-surface-variant">
                        <p className="font-medium text-on-surface">
                          {activeSavedAddress.full_name} · {activeSavedAddress.phone}
                        </p>
                        <p>
                          {activeSavedAddress.address_line}
                          {activeSavedAddress.area ? `, ${activeSavedAddress.area}` : ''},{' '}
                          {activeSavedAddress.city}, {activeSavedAddress.district}
                          {activeSavedAddress.division ? `, ${activeSavedAddress.division}` : ''}
                          {activeSavedAddress.postal_code
                            ? ` - ${activeSavedAddress.postal_code}`
                            : ''}
                        </p>
                      </div>
                    ) : (
                      <div className="font-body text-body-md text-on-surface-variant">
                        <p className="font-medium text-on-surface">
                          {getValues('fullName')} · {getValues('phone')}
                        </p>
                        <p>
                          {getValues('addressLine')}
                          {getValues('area') ? `, ${getValues('area')}` : ''}, {getValues('city')},{' '}
                          {getValues('district')}, {getValues('division')}
                          {getValues('postalCode') ? ` - ${getValues('postalCode')}` : ''}
                        </p>
                      </div>
                    )}
                    {matchedZone && (
                      <p className="pt-1 font-label text-label-md text-primary">
                        Delivery Zone: {matchedZone.zoneName}
                        {matchedZone.estimatedDays ? ` · ${matchedZone.estimatedDays}` : ''}
                      </p>
                    )}
                  </div>

                  {/* Shipping Method Selection */}
                  <div className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
                    <div className="flex items-center gap-gutter-xs">
                      <Truck className="h-5 w-5 text-primary" strokeWidth={1.5} />
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Shipping Method
                      </h2>
                    </div>

                    {!matchedZone ? (
                      <div
                        role="alert"
                        className="rounded-lg border border-error/30 bg-error-container p-gutter-md font-label text-label-md text-on-error-container"
                      >
                        Delivery is currently unavailable for the selected district. Please change
                        your address in Step 1.
                      </div>
                    ) : (
                      <div className="flex flex-col gap-gutter-sm">
                        {shippingMethods.map((method) => {
                          const disabled = method.code === 'express' && !expressAllowed;
                          const selected = effectiveShippingMethodCode === method.code;
                          const computedFee = previewShippingFee(matchedZone, method, subtotal);
                          return (
                            <label
                              key={method.id}
                              className={cn(
                                'flex items-start justify-between gap-gutter-md rounded-xl border p-gutter-md transition-colors',
                                disabled
                                  ? 'cursor-not-allowed border-outline-variant/60 bg-surface-container-low/40 opacity-65'
                                  : selected
                                    ? 'cursor-pointer border-primary bg-surface-container-low/60 ring-1 ring-primary'
                                    : 'cursor-pointer border-outline-variant bg-surface hover:border-primary/60'
                              )}
                            >
                              <div className="flex items-start gap-gutter-sm">
                                <input
                                  type="radio"
                                  name="shipping-method"
                                  checked={selected}
                                  disabled={disabled}
                                  onChange={() => setShippingMethodCode(method.code)}
                                  className="mt-1 accent-primary"
                                />
                                <div>
                                  <p className="font-title text-title-md text-on-surface">
                                    {method.name}
                                  </p>
                                  <p className="font-body text-body-md text-on-surface-variant">
                                    {method.description}
                                    {disabled ? ' (Available inside Dhaka city only.)' : ''}
                                  </p>
                                  <p className="mt-0.5 font-label text-label-sm text-secondary">
                                    Est.{' '}
                                    {method.code === 'standard' && matchedZone.estimatedDays
                                      ? matchedZone.estimatedDays
                                      : (method.estimatedDays ?? '2–5 business days')}
                                  </p>
                                </div>
                              </div>
                              <span className="shrink-0 font-mono text-mono-md font-medium text-primary tabular-nums">
                                {computedFee === 0 ? 'Free' : formatPrice(computedFee)}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Payment Method Selection (DB-driven: COD + Bangladesh Gateways in Sandbox Mode) */}
                  <div className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
                    <div className="flex items-center justify-between gap-gutter-xs">
                      <div className="flex items-center gap-gutter-xs">
                        <CreditCard className="h-5 w-5 text-primary" strokeWidth={1.5} />
                        <h2 className="font-headline text-headline-sm text-on-surface">
                          Payment Method
                        </h2>
                      </div>
                      <Badge variant="outline">BDT (৳)</Badge>
                    </div>

                    <div className="flex flex-col gap-gutter-sm">
                      {paymentMethods.map((pm) => {
                        const isCod = pm.code === 'cod';
                        const isGateway = isOnlineGatewayCode(pm.code);
                        const selectable = isCod || isGateway;
                        const selected = paymentMethod === pm.code;
                        const Icon = isCod
                          ? Banknote
                          : pm.code === 'bkash' || pm.code === 'nagad'
                            ? Smartphone
                            : CreditCard;
                        const meta = isOnlineGatewayCode(pm.code) ? GATEWAY_META[pm.code] : null;
                        return (
                          <label
                            key={pm.id}
                            className={cn(
                              'flex items-start justify-between gap-gutter-md rounded-xl border p-gutter-md transition-colors',
                              !selectable
                                ? 'cursor-not-allowed border-outline-variant/60 bg-surface-container-low/40 opacity-75'
                                : selected
                                  ? 'cursor-pointer border-primary bg-surface-container-low/60 ring-1 ring-primary'
                                  : 'cursor-pointer border-outline-variant bg-surface hover:border-primary/60'
                            )}
                          >
                            <div className="flex items-start gap-gutter-sm">
                              <input
                                type="radio"
                                name="payment-method"
                                checked={selected}
                                disabled={!selectable}
                                onChange={() => setPaymentMethod(pm.code)}
                                className="mt-1 accent-primary"
                              />
                              <div className="flex flex-col gap-0.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <Icon
                                    className="h-4 w-4 text-primary"
                                    strokeWidth={1.5}
                                    aria-hidden="true"
                                  />
                                  <span className="font-title text-title-md text-on-surface">
                                    {pm.name}
                                  </span>
                                  {isCod ? (
                                    <Badge variant="success">Available Now</Badge>
                                  ) : meta ? (
                                    <Badge variant="primary">Sandbox</Badge>
                                  ) : null}
                                </div>
                                <p className="font-body text-body-md text-on-surface-variant">
                                  {meta?.tagline ?? pm.instructions}
                                </p>
                              </div>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Optional Order Note */}
                  <div className="flex flex-col gap-gutter-xs rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
                    <Label htmlFor="co-note">Order Note (Optional)</Label>
                    <Textarea
                      id="co-note"
                      rows={2}
                      maxLength={500}
                      value={customerNote}
                      onChange={(e) => setCustomerNote(e.target.value)}
                      placeholder="Gift wrap request or note for our packing team…"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                    <Button type="button" variant="outline" size="lg" onClick={() => setStep(1)}>
                      <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      <span>Back to Information</span>
                    </Button>
                    <Button
                      type="button"
                      size="lg"
                      disabled={isPlacing || isSyncing || hasBlockingItems || !matchedZone}
                      onClick={() => void handlePlaceOrder()}
                      className="min-w-[220px]"
                    >
                      {isPlacing ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                          <span>{placingLabel}</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                          <span>
                            {isOnlineGatewayCode(paymentMethod)
                              ? `Pay ${formatPrice(finalTotal)} with ${GATEWAY_META[paymentMethod].shortLabel}`
                              : `Place Order · ${formatPrice(finalTotal)}`}
                          </span>
                        </>
                      )}
                    </Button>
                  </div>
                </>
              )}
            </div>

            {/* RIGHT COLUMN: ORDER SUMMARY */}
            <aside
              aria-label="Order Summary"
              className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg lg:sticky lg:top-24 lg:col-span-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-sm text-on-surface">Order Summary</h2>
                <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                  {itemCount} {itemCount === 1 ? 'item' : 'items'}
                </span>
              </div>

              {/* Item snapshots */}
              <ul className="flex max-h-72 flex-col divide-y divide-outline-variant overflow-y-auto pr-1">
                {items.map((item) => (
                  <li key={item.key} className="flex items-center gap-gutter-sm py-gutter-sm">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low">
                      <ProductImage
                        src={item.imageUrl}
                        alt={item.name}
                        aspect="square"
                        zoomOnHover={false}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-title text-body-md font-medium text-on-surface">
                        {item.name}
                      </p>
                      <p className="font-label text-label-sm text-on-surface-variant">
                        Qty {item.quantity}
                        {item.variantLabel ? ` · ${item.variantLabel}` : ''}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-mono-md text-on-surface tabular-nums">
                      {formatPrice(item.unitPrice * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              {/* Coupon Input */}
              <div className="flex flex-col gap-gutter-xs border-t border-outline-variant pt-gutter-md">
                <Label htmlFor="co-coupon" className="inline-flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5 text-primary" strokeWidth={1.75} />
                  <span>Promo / Coupon Code</span>
                </Label>
                <div className="flex gap-gutter-xs">
                  <Input
                    id="co-coupon"
                    value={couponInput}
                    disabled={couponBusy || Boolean(appliedCoupon?.valid)}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter code"
                    className="font-mono uppercase"
                  />
                  {appliedCoupon?.valid ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleRemoveCoupon}
                      className="shrink-0"
                    >
                      <X className="h-4 w-4" strokeWidth={1.75} />
                      <span>Remove</span>
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={couponBusy || isSyncing || !couponInput.trim()}
                      onClick={() => void handleApplyCoupon()}
                      className="shrink-0"
                    >
                      {couponBusy || isSyncing ? (
                        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                      ) : (
                        'Apply'
                      )}
                    </Button>
                  )}
                </div>
                {couponFeedback && (
                  <p
                    role={couponFeedback.kind === 'err' ? 'alert' : 'status'}
                    className={cn(
                      'font-label text-label-sm',
                      couponFeedback.kind === 'ok' ? 'text-success' : 'text-error'
                    )}
                  >
                    {couponFeedback.text}
                  </p>
                )}
              </div>

              {/* Financial Breakdown */}
              <dl className="flex flex-col gap-gutter-xs border-y border-outline-variant py-gutter-md">
                <div className="flex items-center justify-between">
                  <dt className="font-body text-body-md text-on-surface-variant">Subtotal</dt>
                  <dd className="font-mono text-mono-md text-on-surface tabular-nums">
                    {formatPrice(subtotal)}
                  </dd>
                </div>
                {itemSavings > 0 && (
                  <div className="flex items-center justify-between">
                    <dt className="font-body text-body-md text-on-surface-variant">Item Savings</dt>
                    <dd className="font-mono text-mono-md text-success tabular-nums">
                      −{formatPrice(itemSavings)}
                    </dd>
                  </div>
                )}
                {couponDiscount > 0 && (
                  <div className="flex items-center justify-between">
                    <dt className="font-body text-body-md text-on-surface-variant">
                      Coupon ({appliedCoupon?.code})
                    </dt>
                    <dd className="font-mono text-mono-md text-success tabular-nums">
                      −{formatPrice(couponDiscount)}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <dt className="font-body text-body-md text-on-surface-variant">
                    Shipping ({matchedZone?.zoneName ?? 'Select address'})
                  </dt>
                  <dd className="font-mono text-mono-md text-on-surface tabular-nums">
                    {!matchedZone
                      ? 'Unavailable'
                      : shippingFee === 0
                        ? 'Free'
                        : formatPrice(shippingFee)}
                  </dd>
                </div>
              </dl>

              <div className="flex items-center justify-between">
                <span className="font-title text-title-lg text-on-surface">Total Payable</span>
                <span className="font-mono text-title-lg font-semibold text-primary tabular-nums">
                  {formatPrice(finalTotal)}
                </span>
              </div>

              <div className="flex items-start gap-gutter-xs rounded-lg bg-surface-container-low p-gutter-sm">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-secondary"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <p className="font-label text-label-sm text-on-surface-variant">
                  Final prices, stock availability, coupons, and shipping charges are strictly
                  recalculated and locked on our Supabase server when you place your order.
                </p>
              </div>
            </aside>
          </div>
        </Container>
      </SectionWrapper>

      {/* Delete Saved Address Confirm */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Saved Address?</DialogTitle>
            <DialogDescription>
              This permanently removes this address from your account.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-gutter-sm">
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void handleDeleteSavedAddress()}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
