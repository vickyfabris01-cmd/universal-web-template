import { useState } from 'react';
import { getUserMessage } from '@core/services';
import { Alert, Card, CardBody, CardHeader, SeoMeta, Skeleton, Switch, useToast } from '@core/ui';
import { notificationCategories, notificationChannels } from '../config.js';
import { usePreferences } from '../hooks/PreferencesProvider.jsx';

/** Settings > Notifications: choose which messages arrive by email and in the app. Saves as you switch. */
export function NotificationSettingsPage() {
  const { preferences, loaded, update } = usePreferences();
  const toast = useToast();
  const [pending, setPending] = useState(null);

  async function change(category, channel, value) {
    setPending(`${category}.${channel}`);
    try {
      await update({ notifications: { [category]: { [channel]: value } } });
    } catch (error) {
      toast({
        title: 'Could not save your choice',
        description: getUserMessage(error),
        tone: 'danger',
      });
    } finally {
      setPending(null);
    }
  }

  if (!loaded) {
    return (
      <Card>
        <CardBody className="space-y-4">
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-16 w-full" />
        </CardBody>
      </Card>
    );
  }
  return (
    <Card>
      <SeoMeta title="Notifications" noindex />
      <CardHeader
        title="Notifications"
        description="Choose how you hear from us. Changes save automatically."
      />
      <CardBody className="divide-y divide-line">
        {notificationCategories.map((category) => (
          <div key={category.key} className="py-5 first:pt-0 last:pb-0">
            <h3 className="text-sm font-semibold text-fg">{category.label}</h3>
            <p className="mt-0.5 text-sm text-fg-muted">{category.description}</p>
            {category.locked && (
              <Alert tone="info" className="mt-3">
                These are always on so you do not miss anything important about your account.
              </Alert>
            )}
            <div className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
              {notificationChannels.map((channel) => (
                <Switch
                  key={channel.key}
                  label={`${category.label}: ${channel.label}`}
                  checked={Boolean(preferences.notifications[category.key]?.[channel.key])}
                  disabled={category.locked || pending === `${category.key}.${channel.key}`}
                  onChange={(value) => change(category.key, channel.key, value)}
                />
              ))}
            </div>
          </div>
        ))}
      </CardBody>
    </Card>
  );
}

export default NotificationSettingsPage;
