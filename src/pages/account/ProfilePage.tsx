import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Camera, CheckCircle2, Loader2, Save, Trash2, User } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import { formatDashboardDate } from '@/lib/dashboard-i18n';
import { profileSchema, type ProfileFormValues } from '@/schemas/auth.schema';
import {
  removeAvatar,
  updatePreferredLanguage,
  updateProfile,
  uploadAvatar,
  validateAvatarFile,
} from '@/services/account.service';
import { mapAuthError } from '@/services/auth.service';
import { useDashboardPrefs } from '@/stores/dashboard-prefs.store';

/**
 * Customer Profile page reproducing Stitch `edit_profile/code.html` backed by
 * `public.profiles` and the `avatars` Supabase Storage bucket.
 */
export function ProfilePage() {
  const { user, profile, refreshProfile } = useAuth();
  const locale = useDashboardPrefs((s) => s.locale);
  const setLocale = useDashboardPrefs((s) => s.setLocale);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [avatarBusy, setAvatarBusy] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: profile?.full_name ?? '',
      phone: profile?.phone ?? '',
      dateOfBirth: profile?.date_of_birth ?? '',
    },
  });

  useEffect(() => {
    if (profile) {
      reset({
        fullName: profile.full_name ?? '',
        phone: profile.phone ?? '',
        dateOfBirth: profile.date_of_birth ?? '',
      });
    }
  }, [profile, reset]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !user) return;

    const validationError = validateAvatarFile(file);
    if (validationError) {
      setFeedback({ kind: 'err', text: validationError });
      return;
    }

    const localPreview = URL.createObjectURL(file);
    setPreviewUrl(localPreview);
    setAvatarBusy(true);
    setFeedback(null);

    try {
      await uploadAvatar(user.id, file, profile?.avatar_url);
      await refreshProfile();
      setPreviewUrl(null);
      setFeedback({ kind: 'ok', text: 'Profile photo updated!' });
    } catch (err) {
      setPreviewUrl(null);
      setFeedback({ kind: 'err', text: mapAuthError(err) });
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!user || !profile?.avatar_url || avatarBusy) return;
    setAvatarBusy(true);
    setFeedback(null);
    try {
      await removeAvatar(user.id, profile.avatar_url);
      await refreshProfile();
      setFeedback({ kind: 'ok', text: 'Profile photo removed.' });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapAuthError(err) });
    } finally {
      setAvatarBusy(false);
    }
  };

  const onSubmit = async (values: ProfileFormValues) => {
    if (!user) return;
    setFeedback(null);
    try {
      await updateProfile(user.id, {
        full_name: values.fullName,
        phone: values.phone.trim() || null,
        date_of_birth: values.dateOfBirth.trim() || null,
      });
      await refreshProfile();
      setFeedback({ kind: 'ok', text: 'Your profile changes have been saved!' });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapAuthError(err) });
    }
  };

  const activeAvatar = previewUrl || profile?.avatar_url || null;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <span className="font-label text-label-md uppercase tracking-widest text-secondary">
          Personal Details
        </span>
        <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
          Edit Profile
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Update your profile photo, name, and contact details used for future orders.
        </p>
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

      {/* Avatar Section */}
      <section className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-gutter-md">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border border-outline-variant bg-primary-container">
            {activeAvatar ? (
              <img src={activeAvatar} alt="Profile avatar" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-primary">
                <User className="h-8 w-8" strokeWidth={1.5} aria-hidden="true" />
              </div>
            )}
          </div>
          <div>
            <h2 className="font-title text-title-md text-on-surface">Profile Photo</h2>
            <p className="font-label text-label-md text-on-surface-variant">
              JPG, PNG, or WebP · Max 2 MB. Stored securely under your user folder.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-gutter-sm">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleAvatarChange}
            className="hidden"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={avatarBusy}
            onClick={() => fileInputRef.current?.click()}
          >
            {avatarBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Camera className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            )}
            <span>{activeAvatar ? 'Change Photo' : 'Upload Photo'}</span>
          </Button>
          {profile?.avatar_url && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={avatarBusy}
              onClick={handleRemoveAvatar}
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              <span>Remove</span>
            </Button>
          )}
        </div>
      </section>

      {/* Profile Form */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg sm:p-gutter-xl"
      >
        <div className="flex flex-col gap-gutter-xs">
          <Label htmlFor="profile-name">Full Name *</Label>
          <Input
            id="profile-name"
            placeholder="Your full name"
            aria-invalid={Boolean(errors.fullName)}
            {...register('fullName')}
          />
          {errors.fullName && (
            <p className="font-label text-label-md text-error">{errors.fullName.message}</p>
          )}
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="profile-email">Email Address (Read-Only)</Label>
            <div className="flex items-center gap-2">
              <Badge variant={user?.email_confirmed_at ? 'status' : 'warning'}>
                {user?.email_confirmed_at ? 'Verified' : 'Pending'}
              </Badge>
              <Link
                to={ROUTES.accountSecurity}
                className="font-label text-label-sm text-primary hover:underline"
              >
                Change email
              </Link>
            </div>
          </div>
          <Input id="profile-email" value={user?.email ?? ''} disabled readOnly />
          <p className="font-label text-label-sm text-on-surface-variant">
            Email changes are managed securely through authentication verification.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
          <div className="flex flex-col gap-gutter-xs">
            <Label htmlFor="profile-language">Preferred Language</Label>
            <select
              id="profile-language"
              value={locale}
              onChange={(e) => {
                const next = e.target.value === 'bn' ? 'bn' : 'en';
                setLocale(next);
                if (user) void updatePreferredLanguage(user.id, next);
              }}
              className="h-10 w-full rounded-DEFAULT border border-outline-variant bg-surface px-3 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
            >
              <option value="en">English</option>
              <option value="bn">বাংলা (Bangla)</option>
            </select>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <Label htmlFor="profile-created">Member Since</Label>
            <Input
              id="profile-created"
              value={user?.created_at ? formatDashboardDate(user.created_at, locale) : '—'}
              disabled
              readOnly
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
          <div className="flex flex-col gap-gutter-xs">
            <Label htmlFor="profile-phone">Phone Number</Label>
            <Input
              id="profile-phone"
              type="tel"
              placeholder="01712-345678"
              aria-invalid={Boolean(errors.phone)}
              {...register('phone')}
            />
            {errors.phone && (
              <p className="font-label text-label-md text-error">{errors.phone.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <Label htmlFor="profile-dob">Date of Birth (Optional)</Label>
            <Input
              id="profile-dob"
              type="date"
              aria-invalid={Boolean(errors.dateOfBirth)}
              {...register('dateOfBirth')}
            />
            {errors.dateOfBirth && (
              <p className="font-label text-label-md text-error">{errors.dateOfBirth.message}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-gutter-sm pt-gutter-xs">
          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
                <span>Saving…</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                <span>Save Changes</span>
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
