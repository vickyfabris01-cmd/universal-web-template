import { useEffect, useState } from 'react';
import { hasBucket, getStorage } from '@adapters/storage/runtime.js';
import { buildObjectPath } from '@adapters/storage';
import { getUserMessage, validate } from '@core/services';
import {
  Alert,
  Avatar,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  FormField,
  Input,
  SeoMeta,
  Skeleton,
  useToast,
} from '@core/ui';
import { useAccess } from '@core/routing';
import { useProfile } from '../hooks/ProfileProvider.jsx';
import { profileSchema, validateAvatarFile } from '../validation/schemas.js';

/** Settings > Profile: name, phone and (when an "avatars" bucket is configured) a profile picture. */
export function ProfileSettingsPage({ storage }) {
  const { profile, status, update } = useProfile();
  if (status === 'loading' || status === 'idle') {
    return (
      <Card>
        <CardBody className="space-y-4">
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-10 w-full" />
        </CardBody>
      </Card>
    );
  }
  if (!profile) {
    return (
      <Alert tone="danger" title="Could not load your profile">
        Refresh the page. If this keeps happening, contact an administrator.
      </Alert>
    );
  }
  return <ProfileForm key={profile.id} profile={profile} update={update} storage={storage} />;
}

function ProfileForm({ profile, update, storage }) {
  const { user } = useAccess();
  const toast = useToast();
  const [values, setValues] = useState({ fullName: profile.fullName, phone: profile.phone ?? '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [formError, setFormError] = useState(null);
  const avatarsEnabled = storage ? true : hasBucket('avatars');

  useEffect(() => {
    setValues({ fullName: profile.fullName, phone: profile.phone ?? '' });
  }, [profile]);

  async function save(event) {
    event.preventDefault();
    const result = validate(values, profileSchema);
    setErrors(result.errors);
    setFormError(null);
    if (!result.valid) return;
    setBusy(true);
    try {
      await update({ fullName: values.fullName, phone: values.phone });
      toast({ title: 'Profile saved', tone: 'success' });
    } catch (error) {
      setFormError(getUserMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function changeAvatar(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const problem = validateAvatarFile(file);
    if (problem) {
      toast({ title: 'Cannot use that image', description: problem, tone: 'danger' });
      return;
    }
    setAvatarBusy(true);
    try {
      const bucket = (storage ?? getStorage()).get('avatars');
      const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
      const ref = await bucket.upload(
        `${user.id}/${buildObjectPath(`avatar.${ext}`).split('/').pop()}`,
        file,
        { contentType: file.type },
      );
      const url = await bucket.getUrl(ref.path);
      await update({
        fullName: values.fullName || profile.fullName,
        phone: values.phone,
        avatarUrl: url,
      });
      toast({ title: 'Profile picture updated', tone: 'success' });
    } catch (error) {
      toast({
        title: 'Could not upload the picture',
        description: getUserMessage(error),
        tone: 'danger',
      });
    } finally {
      setAvatarBusy(false);
    }
  }

  async function removeAvatar() {
    setAvatarBusy(true);
    try {
      await update({
        fullName: values.fullName || profile.fullName,
        phone: values.phone,
        avatarUrl: null,
      });
      toast({ title: 'Profile picture removed', tone: 'success' });
    } catch (error) {
      toast({
        title: 'Could not remove the picture',
        description: getUserMessage(error),
        tone: 'danger',
      });
    } finally {
      setAvatarBusy(false);
    }
  }

  return (
    <Card>
      <SeoMeta title="Profile" noindex />
      <CardHeader title="Profile" description="How you appear to other people in the app." />
      <form onSubmit={save} noValidate>
        <CardBody className="space-y-6">
          {formError && (
            <Alert tone="danger" title="Could not save your profile">
              {formError}
            </Alert>
          )}
          <div className="flex items-center gap-4">
            <Avatar
              name={profile.fullName || profile.email || ''}
              src={profile.avatarUrl}
              size={64}
            />
            {avatarsEnabled && (
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex h-8 cursor-pointer items-center rounded-control border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-surface-muted">
                  {avatarBusy ? 'Uploading…' : 'Change picture'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={changeAvatar}
                    disabled={avatarBusy}
                    aria-label="Upload profile picture"
                  />
                </label>
                {profile.avatarUrl && (
                  <Button size="sm" variant="ghost" onClick={removeAvatar} disabled={avatarBusy}>
                    Remove
                  </Button>
                )}
              </div>
            )}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Full name" error={errors.fullName} required>
              <Input
                autoComplete="name"
                value={values.fullName}
                onChange={(e) => setValues((v) => ({ ...v, fullName: e.target.value }))}
              />
            </FormField>
            <FormField label="Phone" hint="Optional." error={errors.phone}>
              <Input
                type="tel"
                autoComplete="tel"
                value={values.phone}
                onChange={(e) => setValues((v) => ({ ...v, phone: e.target.value }))}
              />
            </FormField>
            <FormField label="Email" hint="Change it from the Account page.">
              <Input value={profile.email ?? ''} disabled readOnly />
            </FormField>
          </div>
        </CardBody>
        <CardFooter>
          <Button type="submit" loading={busy}>
            Save changes
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

export default ProfileSettingsPage;
