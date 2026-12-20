import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { createFakeSupabase, opsFor } from '@core/testing/fakeSupabase.js';
import { AccessProvider } from '@core/routing';
import { AppError } from '@core/services';
import { ThemeProvider, ToastProvider, useTheme } from '@core/ui';
import { createConfig } from '@core/config';
import { PreferencesProvider, usePreferences } from '../hooks/PreferencesProvider.jsx';
import { NotificationSettingsPage } from '../pages/NotificationSettingsPage.jsx';
import {
  createPreferencesService,
  defaultPreferences,
  isNotificationEnabled,
  mergePreferences,
} from '../services/preferencesService.js';

describe('mergePreferences', () => {
  it('fills defaults, ignores junk, and keeps locked categories on', () => {
    const merged = mergePreferences({
      theme: 'sparkly',
      notifications: {
        updates: { email: false, inApp: 'yes' },
        account: { email: false },
        bogus: { email: false },
      },
      settings: 'x',
    });
    expect(merged.theme).toBeNull();
    expect(merged.notifications.updates).toEqual({ email: false, inApp: true });
    expect(merged.notifications.account).toEqual({ email: true, inApp: true });
    expect(merged.notifications.bogus).toBeUndefined();
    expect(merged.settings).toEqual({});
    expect(mergePreferences(null)).toEqual(defaultPreferences());
    expect(mergePreferences({ theme: 'dark', settings: { a: 1 } })).toMatchObject({
      theme: 'dark',
      settings: { a: 1 },
    });
  });

  it('answers notification questions, defaulting unknown categories to on', () => {
    const prefs = mergePreferences({ notifications: { updates: { email: false } } });
    expect(isNotificationEnabled(prefs, 'updates', 'email')).toBe(false);
    expect(isNotificationEnabled(prefs, 'updates', 'inApp')).toBe(true);
    expect(isNotificationEnabled(prefs, 'brand-new-category', 'email')).toBe(true);
    expect(isNotificationEnabled(null, 'updates', 'email')).toBe(true);
  });
});

describe('preferencesService', () => {
  it('reads (merging defaults) and upserts by user', async () => {
    const { client, log } = createFakeSupabase({
      tables: {
        user_preferences: { data: { theme: 'dark', notifications: {}, settings: {} }, error: null },
      },
    });
    const service = createPreferencesService({ getClient: () => client });
    expect((await service.getPreferences('u1')).theme).toBe('dark');
    await service.savePreferences('u1', {
      theme: 'light',
      notifications: { account: { email: true, inApp: true } },
      settings: { a: 1 },
    });
    expect(opsFor(log, 'user_preferences', 1)[0]).toEqual([
      'upsert',
      {
        user_id: 'u1',
        theme: 'light',
        notifications: { account: { email: true, inApp: true } },
        settings: { a: 1 },
      },
      { onConflict: 'user_id' },
    ]);
  });

  it('treats a missing row as defaults', async () => {
    const { client } = createFakeSupabase({
      tables: { user_preferences: { data: null, error: null } },
    });
    expect(
      await createPreferencesService({ getClient: () => client }).getPreferences('u1'),
    ).toEqual(defaultPreferences());
  });
});

const user = { id: 'u1' };
function fakeService(stored = defaultPreferences(), over = {}) {
  return {
    getPreferences: vi.fn(async () => stored),
    savePreferences: vi.fn(async (_id, prefs) =>
      mergePreferences({
        theme: prefs.theme,
        notifications: prefs.notifications,
        settings: prefs.settings,
      }),
    ),
    ...over,
  };
}

function Harness({ service, access = { isAuthenticated: true, user, status: 'ready' }, children }) {
  return (
    <MemoryRouter>
      <ThemeProvider config={createConfig({ theme: { default: 'light' } })}>
        <ToastProvider>
          <AccessProvider value={access}>
            <PreferencesProvider service={service}>{children}</PreferencesProvider>
          </AccessProvider>
        </ToastProvider>
      </ThemeProvider>
    </MemoryRouter>
  );
}

function Probe() {
  const { preferences, loaded, update } = usePreferences();
  const { mode, setMode } = useTheme();
  return (
    <>
      <p>{`loaded:${loaded}|theme:${preferences.theme}|mode:${mode}|compact:${preferences.settings.compact ?? '-'}|upd:${preferences.notifications.updates.email}`}</p>
      <button onClick={() => update({ settings: { compact: true } })}>compact</button>
      <button onClick={() => update({ notifications: { updates: { email: false } } })}>mute</button>
      <button onClick={() => setMode('dark')}>go dark</button>
    </>
  );
}

describe('PreferencesProvider', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = '';
  });

  it('applies the saved theme after loading', async () => {
    render(
      <Harness service={fakeService(mergePreferences({ theme: 'dark' }))}>
        <Probe />
      </Harness>,
    );
    expect(await screen.findByText(/loaded:true\|theme:dark\|mode:dark/)).toBeInTheDocument();
  });

  it('saves a theme change made elsewhere in the app, but not the initial load', async () => {
    const service = fakeService(mergePreferences({ theme: 'light' }));
    render(
      <Harness service={service}>
        <Probe />
      </Harness>,
    );
    await screen.findByText(/loaded:true/);
    expect(service.savePreferences).not.toHaveBeenCalled();
    await userEvent.click(screen.getByText('go dark'));
    await waitFor(() =>
      expect(service.savePreferences).toHaveBeenCalledWith(
        'u1',
        expect.objectContaining({ theme: 'dark' }),
      ),
    );
  });

  it('does not write a row just because someone signed in with no saved theme', async () => {
    const service = fakeService();
    render(
      <Harness service={service}>
        <Probe />
      </Harness>,
    );
    await screen.findByText(/loaded:true/);
    await act(async () => {});
    expect(service.savePreferences).not.toHaveBeenCalled();
  });

  it('merges settings and notification changes key by key', async () => {
    const service = fakeService();
    render(
      <Harness service={service}>
        <Probe />
      </Harness>,
    );
    await screen.findByText(/loaded:true/);
    await userEvent.click(screen.getByText('compact'));
    await userEvent.click(screen.getByText('mute'));
    await screen.findByText(/compact:true\|upd:false/);
    const last = service.savePreferences.mock.calls.at(-1)[1];
    expect(last.settings).toEqual({ compact: true });
    expect(last.notifications.updates).toEqual({ email: false, inApp: true });
    expect(last.notifications.activity).toEqual({ email: true, inApp: true });
  });

  it('rolls back and rethrows when saving fails', async () => {
    const service = fakeService(defaultPreferences(), {
      savePreferences: vi.fn().mockRejectedValue(new Error('offline')),
    });
    let failure;
    function Trigger() {
      const { update, preferences } = usePreferences();
      return (
        <button
          onClick={() => update({ settings: { a: 1 } }).catch((e) => (failure = e))}
        >{`a:${preferences.settings.a ?? '-'}`}</button>
      );
    }
    render(
      <Harness service={service}>
        <Trigger />
      </Harness>,
    );
    await userEvent.click(await screen.findByRole('button', { name: 'a:-' }));
    await waitFor(() => expect(failure).toBeInstanceOf(Error));
    expect(screen.getByRole('button', { name: 'a:-' })).toBeInTheDocument();
  });

  it('does not load anything for anonymous visitors', async () => {
    const service = fakeService();
    render(
      <Harness service={service} access={{ isAuthenticated: false, user: null, status: 'ready' }}>
        <Probe />
      </Harness>,
    );
    expect(screen.getByText(/loaded:false/)).toBeInTheDocument();
    expect(service.getPreferences).not.toHaveBeenCalled();
  });

  it('requires its provider', () => {
    const spy = console.error;
    console.error = () => {};
    expect(() => render(<Probe />)).toThrow();
    console.error = spy;
  });
});

describe('NotificationSettingsPage', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = '';
  });

  it('shows switches per category and channel, with locked ones disabled', async () => {
    render(
      <Harness service={fakeService()}>
        <NotificationSettingsPage />
      </Harness>,
    );
    const locked = await screen.findByRole('switch', { name: 'Account and security: Email' });
    expect(locked).toBeDisabled();
    expect(locked).toBeChecked();
    expect(screen.getByRole('switch', { name: 'News and updates: Email' })).not.toBeDisabled();
  });

  it('saves a change as soon as a switch is flipped', async () => {
    const service = fakeService();
    render(
      <Harness service={service}>
        <NotificationSettingsPage />
      </Harness>,
    );
    await userEvent.click(await screen.findByRole('switch', { name: 'News and updates: Email' }));
    await waitFor(() => expect(service.savePreferences).toHaveBeenCalled());
    expect(service.savePreferences.mock.calls[0][1].notifications.updates.email).toBe(false);
    await waitFor(() =>
      expect(screen.getByRole('switch', { name: 'News and updates: Email' })).not.toBeChecked(),
    );
  });

  it('tells the person when a change could not be saved and keeps the old value', async () => {
    const service = fakeService(defaultPreferences(), {
      savePreferences: vi
        .fn()
        .mockRejectedValue(new AppError('x', { userMessage: 'Please sign in to continue.' })),
    });
    render(
      <Harness service={service}>
        <NotificationSettingsPage />
      </Harness>,
    );
    await userEvent.click(await screen.findByRole('switch', { name: 'News and updates: Email' }));
    expect(await screen.findByText('Could not save your choice')).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'News and updates: Email' })).toBeChecked();
  });
});
