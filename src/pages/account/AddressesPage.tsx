import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Edit3, Loader2, MapPin, Plus, Trash2 } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingState } from '@/components/common/LoadingState';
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
import { addressSchema, type AddressFormValues } from '@/schemas/auth.schema';
import {
  createAddress,
  deleteAddress,
  fetchAddresses,
  setDefaultAddress,
  updateAddress,
  type AddressRow,
} from '@/services/account.service';
import { mapAuthError } from '@/services/auth.service';

const EMPTY_FORM: AddressFormValues = {
  fullName: '',
  phone: '',
  division: 'Dhaka',
  district: 'Dhaka',
  city: '',
  area: '',
  addressLine: '',
  postalCode: '',
  addressType: 'home',
  isDefault: false,
};

/**
 * Customer Address Book reproducing Stitch `address_book/code.html` backed by
 * `public.addresses` with Bangladesh Division -> District support.
 */
export function AddressesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? '';

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AddressRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AddressRow | null>(null);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const addressesQuery = useQuery({
    queryKey: ['account', 'addresses', userId],
    queryFn: () => fetchAddresses(userId),
    enabled: Boolean(userId),
  });

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<AddressFormValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: EMPTY_FORM,
  });

  const selectedDivision = useWatch({ control, name: 'division' }) || 'Dhaka';
  const isDefaultChecked = useWatch({ control, name: 'isDefault' }) ?? false;
  const districtOptions = getDistrictsForDivision(selectedDivision);

  const openAdd = () => {
    setEditing(null);
    reset({
      ...EMPTY_FORM,
      isDefault: (addressesQuery.data?.length ?? 0) === 0,
    });
    setFormOpen(true);
    setFeedback(null);
  };

  const openEdit = (addr: AddressRow) => {
    setEditing(addr);
    reset({
      fullName: addr.full_name,
      phone: addr.phone,
      division: addr.division || 'Dhaka',
      district: addr.district,
      city: addr.city,
      area: addr.area ?? '',
      addressLine: addr.address_line,
      postalCode: addr.postal_code ?? '',
      addressType: addr.address_type,
      isDefault: addr.is_default,
    });
    setFormOpen(true);
    setFeedback(null);
  };

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['account', 'addresses', userId] });
  };

  const onSubmit = async (values: AddressFormValues) => {
    if (!userId) return;
    setFeedback(null);
    const payload = {
      full_name: values.fullName,
      phone: values.phone,
      division: values.division,
      district: values.district,
      city: values.city,
      area: values.area.trim() || null,
      address_line: values.addressLine,
      postal_code: values.postalCode.trim() || null,
      address_type: values.addressType,
      is_default: values.isDefault,
    };

    try {
      if (editing) {
        await updateAddress(userId, editing.id, payload);
        setFeedback({ kind: 'ok', text: 'Address updated successfully.' });
      } else {
        await createAddress(userId, payload);
        setFeedback({ kind: 'ok', text: 'Delivery address saved to your address book!' });
      }
      await refresh();
      setFormOpen(false);
    } catch (err) {
      setFeedback({ kind: 'err', text: mapAuthError(err) });
    }
  };

  const handleSetDefault = async (addressId: string) => {
    if (!userId) return;
    setActionBusy(addressId);
    setFeedback(null);
    try {
      await setDefaultAddress(userId, addressId);
      await refresh();
      setFeedback({ kind: 'ok', text: 'Default delivery address updated.' });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapAuthError(err) });
    } finally {
      setActionBusy(null);
    }
  };

  const confirmDelete = async () => {
    if (!userId || !deleteTarget) return;
    setActionBusy(deleteTarget.id);
    setFeedback(null);
    try {
      await deleteAddress(userId, deleteTarget.id);
      await refresh();
      setDeleteTarget(null);
      setFeedback({ kind: 'ok', text: 'Address removed.' });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapAuthError(err) });
    } finally {
      setActionBusy(null);
    }
  };

  const addresses = addressesQuery.data ?? [];

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <span className="font-label text-label-md uppercase tracking-widest text-secondary">
            Delivery Locations
          </span>
          <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
            Address Book
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Manage your saved delivery addresses across Bangladesh.
          </p>
        </div>

        <Button type="button" onClick={openAdd}>
          <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Add New Address</span>
        </Button>
      </div>

      {feedback && (
        <div
          role={feedback.kind === 'err' ? 'alert' : 'status'}
          className={
            feedback.kind === 'ok'
              ? 'flex items-center gap-gutter-sm rounded-lg border border-success/30 bg-success-container px-gutter-md py-gutter-sm font-label text-label-md text-success'
              : 'flex items-center gap-gutter-sm rounded-lg border border-error/30 bg-error-container px-gutter-md py-gutter-sm font-label text-label-md text-on-error-container'
          }
        >
          {feedback.kind === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {addressesQuery.isLoading ? (
        <LoadingState label="Loading saved addresses…" />
      ) : addresses.length === 0 ? (
        <EmptyState
          icon={<MapPin className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />}
          title="No Saved Addresses Yet"
          description="Add a home or office delivery address in Bangladesh for faster checkout."
          action={
            <Button type="button" onClick={openAdd}>
              <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Add Your First Address</span>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
          {addresses.map((addr) => (
            <article
              key={addr.id}
              className="flex flex-col justify-between gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg"
            >
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex flex-wrap items-center gap-gutter-xs">
                  <h2 className="font-title text-title-md text-on-surface capitalize">
                    {addr.address_type} — {addr.district}
                  </h2>
                  {addr.is_default && <Badge variant="primary">Default</Badge>}
                </div>
                <p className="font-body text-body-md text-on-surface">{addr.full_name}</p>
                <p className="font-label text-label-md text-on-surface-variant">{addr.phone}</p>
                <p className="font-body text-body-md text-on-surface-variant">
                  {addr.address_line}
                  {addr.area ? `, ${addr.area}` : ''}
                </p>
                <p className="font-label text-label-md text-on-surface-variant">
                  {addr.city}, {addr.district}
                  {addr.division ? `, ${addr.division}` : ''}
                  {addr.postal_code ? ` ${addr.postal_code}` : ''} · {addr.country}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm border-t border-outline-variant pt-gutter-sm">
                <Button type="button" variant="outline" size="sm" onClick={() => openEdit(addr)}>
                  <Edit3 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Edit</span>
                </Button>
                {!addr.is_default && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={actionBusy === addr.id}
                    onClick={() => handleSetDefault(addr.id)}
                  >
                    <span>Set as Default</span>
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={actionBusy === addr.id}
                  onClick={() => setDeleteTarget(addr)}
                  className="ml-auto text-error hover:bg-error-container hover:text-error"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Delete</span>
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Address' : 'Add New Address'}</DialogTitle>
            <DialogDescription>
              Enter your complete Bangladeshi delivery details below.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="flex flex-col gap-gutter-sm"
          >
            <div className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2">
              <div className="flex flex-col gap-gutter-xs">
                <Label htmlFor="addr-name">Recipient Full Name *</Label>
                <Input
                  id="addr-name"
                  aria-invalid={Boolean(errors.fullName)}
                  {...register('fullName')}
                />
                {errors.fullName && (
                  <p className="font-label text-label-md text-error">{errors.fullName.message}</p>
                )}
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <Label htmlFor="addr-phone">Phone Number *</Label>
                <Input
                  id="addr-phone"
                  type="tel"
                  placeholder="01712-345678"
                  aria-invalid={Boolean(errors.phone)}
                  {...register('phone')}
                />
                {errors.phone && (
                  <p className="font-label text-label-md text-error">{errors.phone.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2">
              <div className="flex flex-col gap-gutter-xs">
                <Label htmlFor="addr-division">Division *</Label>
                <select
                  id="addr-division"
                  className="h-10 w-full rounded-lg border border-outline-variant bg-surface-bright px-gutter-md font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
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
                {errors.division && (
                  <p className="font-label text-label-md text-error">{errors.division.message}</p>
                )}
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <Label htmlFor="addr-district">District *</Label>
                <select
                  id="addr-district"
                  className="h-10 w-full rounded-lg border border-outline-variant bg-surface-bright px-gutter-md font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  {...register('district')}
                >
                  {districtOptions.map((dist) => (
                    <option key={dist} value={dist}>
                      {dist}
                    </option>
                  ))}
                </select>
                {errors.district && (
                  <p className="font-label text-label-md text-error">{errors.district.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-3">
              <div className="flex flex-col gap-gutter-xs">
                <Label htmlFor="addr-city">City / Upazila *</Label>
                <Input
                  id="addr-city"
                  placeholder="e.g. Dhaka South"
                  aria-invalid={Boolean(errors.city)}
                  {...register('city')}
                />
                {errors.city && (
                  <p className="font-label text-label-md text-error">{errors.city.message}</p>
                )}
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <Label htmlFor="addr-area">Area / Thana</Label>
                <Input id="addr-area" placeholder="e.g. Dhanmondi" {...register('area')} />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <Label htmlFor="addr-postal">Postal Code</Label>
                <Input
                  id="addr-postal"
                  placeholder="1205"
                  aria-invalid={Boolean(errors.postalCode)}
                  {...register('postalCode')}
                />
                {errors.postalCode && (
                  <p className="font-label text-label-md text-error">{errors.postalCode.message}</p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <Label htmlFor="addr-line">Detailed Address *</Label>
              <Textarea
                id="addr-line"
                rows={2}
                placeholder="House, Road, Flat / Floor, Landmark"
                aria-invalid={Boolean(errors.addressLine)}
                {...register('addressLine')}
              />
              {errors.addressLine && (
                <p className="font-label text-label-md text-error">{errors.addressLine.message}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-xs">
              <div className="flex items-center gap-gutter-sm">
                <Label htmlFor="addr-type">Label:</Label>
                <select
                  id="addr-type"
                  className="h-9 rounded-full border border-outline-variant bg-surface-bright px-gutter-md font-label text-label-md text-on-surface"
                  {...register('addressType')}
                >
                  <option value="home">Home</option>
                  <option value="office">Office</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="flex items-center gap-gutter-xs">
                <Checkbox
                  id="addr-default"
                  checked={isDefaultChecked}
                  onCheckedChange={(checked) => setValue('isDefault', Boolean(checked))}
                />
                <Label htmlFor="addr-default" className="cursor-pointer font-body">
                  Set as default delivery address
                </Label>
              </div>
            </div>

            <DialogFooter className="pt-gutter-sm">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>Saving…</span>
                  </>
                ) : (
                  <span>{editing ? 'Update Address' : 'Save Address'}</span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Saved Address?</DialogTitle>
            <DialogDescription>
              This removes the delivery address from your account permanently.
            </DialogDescription>
          </DialogHeader>
          {deleteTarget && (
            <p className="font-body text-body-md text-on-surface-variant">
              {deleteTarget.full_name} — {deleteTarget.address_line}, {deleteTarget.district}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={Boolean(actionBusy)}
              onClick={confirmDelete}
            >
              Delete Address
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
