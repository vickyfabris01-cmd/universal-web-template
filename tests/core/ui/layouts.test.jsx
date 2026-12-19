import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, RouterProvider, createMemoryRouter } from 'react-router-dom';
import {
  AboutSection,
  AppShell,
  ArticleLayout,
  AuthLayout,
  ContactForm,
  FaqList,
  FeatureGrid,
  Hero,
  PageHeader,
  ProfileHeader,
  PublicLayout,
  SeoMeta,
  SettingsLayout,
  StatCard,
  ActivityList,
  Testimonials,
  ThemeProvider,
  ToastProvider,
  pageTitle,
} from '@core/ui';
import { toRouteObject, AccessProvider } from '@core/routing';
import { routeRegistry } from '@core/app';
import { RouteErrorPage } from '@core/app/pages';
import { createConfig } from '@core/config';

const wrap = (ui, path = '/') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <ThemeProvider>{ui}</ThemeProvider>
    </MemoryRouter>,
  );

describe('PublicLayout', () => {
  it('renders navigation, a skip link, the page and the footer; the mobile menu opens and closes', async () => {
    render(
      <MemoryRouter>
        <ThemeProvider>
          <Routes>
            <Route
              element={
                <PublicLayout
                  navItems={[
                    { label: 'Home', to: '/' },
                    { label: 'Pricing', to: '/pricing' },
                  ]}
                  footerGroups={[
                    { title: 'Explore', links: [{ label: 'Pricing', to: '/pricing' }] },
                  ]}
                />
              }
            >
              <Route index element={<p>page body</p>} />
            </Route>
          </Routes>
        </ThemeProvider>
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: /skip to main/i })).toHaveAttribute('href', '#main');
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    expect(screen.getByText('page body')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    const toggle = screen.getByRole('button', { name: 'Open menu' });
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('navigation', { name: 'Mobile' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close menu' }));
    expect(screen.queryByRole('navigation', { name: 'Mobile' })).not.toBeInTheDocument();
  });
});

describe('AppShell', () => {
  const navItems = [
    { label: 'Overview', to: '/app', icon: 'dashboard', end: true },
    { label: 'Settings', to: '/app/settings', icon: 'settings', group: 'Account' },
    { label: 'Profile', to: '/app/settings/profile', group: 'Account' },
  ];
  const shell = (path) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <ThemeProvider>
          <Routes>
            <Route
              path="/app"
              element={
                <AppShell
                  navItems={navItems}
                  breadcrumbs={[{ label: 'App', to: '/app' }, { label: 'Overview' }]}
                />
              }
            >
              <Route index element={<p>overview page</p>} />
              <Route path="settings/profile" element={<p>profile page</p>} />
            </Route>
          </Routes>
        </ThemeProvider>
      </MemoryRouter>,
    );

  it('shows the sidebar, group headings, breadcrumbs and page', () => {
    shell('/app');
    const nav = screen.getAllByRole('navigation', { name: 'Application' })[0];
    expect(within(nav).getByText('Account')).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Overview' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByText('overview page')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();
  });

  it('keeps a parent item active on child pages but not the root item', () => {
    shell('/app/settings/profile');
    const nav = screen.getAllByRole('navigation', { name: 'Application' })[0];
    expect(within(nav).getByRole('link', { name: 'Settings' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: 'Overview' })).not.toHaveAttribute('aria-current');
  });

  it('opens the navigation drawer and closes it with Escape', async () => {
    shell('/app');
    await userEvent.click(screen.getByRole('button', { name: 'Open navigation' }));
    expect(screen.getByRole('dialog', { name: 'Navigation' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Navigation' })).not.toBeInTheDocument();
  });
});

describe('page layouts', () => {
  it('PageHeader shows title, description, breadcrumbs and actions', () => {
    wrap(
      <PageHeader
        title="Invoices"
        description="All invoices."
        actions={<button>New</button>}
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Invoices' }]}
      />,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Invoices' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New' })).toBeInTheDocument();
  });

  it('AuthLayout renders children or an outlet', () => {
    wrap(
      <AuthLayout title="Sign in" subtitle="Welcome back" footer={<span>footer</span>}>
        <p>form here</p>
      </AuthLayout>,
    );
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.getByText('form here')).toBeInTheDocument();
  });

  it('SettingsLayout shows section links and the active section', () => {
    render(
      <MemoryRouter initialEntries={['/s/a']}>
        <Routes>
          <Route
            path="/s"
            element={
              <SettingsLayout
                sections={[
                  { label: 'A', to: '/s/a' },
                  { label: 'B', to: '/s/b' },
                ]}
              />
            }
          >
            <Route path="a" element={<p>section a</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText('section a')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'A' })).toHaveAttribute('aria-current', 'page');
  });

  it('ProfileHeader, StatCard and ActivityList render their data', () => {
    render(
      <>
        <ProfileHeader name="Amina Wanjiku" subtitle="amina@example.com" />
        <StatCard label="Revenue" value="KES 10" change="+5%" trend="up" hint="this month" />
        <ActivityList items={[{ id: 1, title: 'Invoice paid', time: '2 min ago' }]} />
      </>,
    );
    expect(screen.getByRole('heading', { name: 'Amina Wanjiku' })).toBeInTheDocument();
    expect(screen.getByText('Up')).toHaveClass('sr-only');
    expect(screen.getByText('KES 10')).toBeInTheDocument();
    expect(screen.getByText('Invoice paid')).toBeInTheDocument();
  });
});

describe('public sections', () => {
  it('renders hero, features, about, testimonials, faq and article', async () => {
    wrap(
      <>
        <Hero
          title="Big promise"
          subtitle="Small print"
          actions={<button>Start</button>}
          aside={<div>aside</div>}
        />
        <FeatureGrid items={[{ title: 'Fast', description: 'Very fast.', icon: 'check' }]} />
        <AboutSection stats={[{ value: '31', label: 'modules' }]}>
          <p>About body</p>
        </AboutSection>
        <Testimonials items={[{ quote: 'Great', name: 'Amina', role: 'Admin' }]} />
        <FaqList items={[{ id: 'q', question: 'Why?', answer: 'Because.' }]} />
        <ArticleLayout title="Post" meta="1 Jan">
          <h2>Heading</h2>
          <p>Text</p>
        </ArticleLayout>
      </>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Big promise' })).toBeInTheDocument();
    expect(screen.getByText('Very fast.')).toBeInTheDocument();
    expect(screen.getByText('modules')).toBeInTheDocument();
    expect(screen.getByText(/“Great”/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Why?' }));
    expect(screen.getByText('Because.')).toBeInTheDocument();
    expect(screen.getByRole('article')).toBeInTheDocument();
  });

  it('ContactForm validates before sending, then reports success', async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    render(<ContactForm onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole('button', { name: 'Send message' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/name/i)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Enter your email address.')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText(/name/i), 'Amina');
    await userEvent.type(screen.getByLabelText(/email/i), 'amina@example.com');
    await userEvent.type(screen.getByLabelText(/message/i), 'Hello, I need a quote.');
    await userEvent.click(screen.getByRole('button', { name: 'Send message' }));
    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Amina',
      email: 'amina@example.com',
      message: 'Hello, I need a quote.',
    });
    expect(await screen.findByText('Message sent')).toBeInTheDocument();
  });

  it('ContactForm shows a helpful error when sending fails and keeps the input', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('down'));
    render(<ContactForm onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText(/name/i), 'A');
    await userEvent.type(screen.getByLabelText(/email/i), 'a@b.co');
    await userEvent.type(screen.getByLabelText(/message/i), 'Long enough message');
    await userEvent.click(screen.getByRole('button', { name: 'Send message' }));
    expect(await screen.findByText('Message not sent')).toBeInTheDocument();
    expect(screen.getByLabelText(/name/i)).toHaveValue('A');
  });
});

describe('SEO', () => {
  it('builds titles from the template', () => {
    const config = createConfig({ seo: { titleTemplate: '%s | Shop', defaultTitle: 'Shop' } });
    expect(pageTitle('Pricing', config)).toBe('Pricing | Shop');
    expect(pageTitle('', config)).toBe('Shop');
  });

  it('sets title and meta tags, and restores them when the page unmounts', () => {
    document.title = 'before';
    const { unmount } = render(
      <SeoMeta
        title="Pricing"
        description="Plans and prices"
        noindex
        image="javascript:alert(1)"
      />,
    );
    expect(document.title).toBe('Pricing | Universal Web Foundation');
    expect(document.head.querySelector('meta[name="description"]')).toHaveAttribute(
      'content',
      'Plans and prices',
    );
    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex, nofollow',
    );
    expect(document.head.querySelector('meta[property="og:image"]')).toHaveAttribute('content', '');
    unmount();
    expect(document.title).toBe('before');
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
  });
});

describe('demo application', () => {
  const renderAt = (path) => {
    const router = createMemoryRouter(
      routeRegistry.all().map((r) => toRouteObject(r, { errorElement: <RouteErrorPage /> })),
      { initialEntries: [path] },
    );
    return render(
      <ThemeProvider>
        <ToastProvider>
          <AccessProvider>
            <RouterProvider router={router} />
          </AccessProvider>
        </ToastProvider>
      </ThemeProvider>,
    );
  };

  it('home page has one h1, the sections and a working contact form', async () => {
    renderAt('/');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'Built for repeat use' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send message' })).toBeInTheDocument();
  });

  it('component showcase switches between every group without errors', async () => {
    renderAt('/components');
    for (const name of ['Forms', 'Feedback', 'Navigation', 'Data', 'Foundations']) {
      await userEvent.click(screen.getByRole('tab', { name }));
      expect(screen.getAllByRole('tabpanel')[0]).toBeInTheDocument();
    }
    await userEvent.click(screen.getByRole('tab', { name: 'Feedback' }));
    await userEvent.click(screen.getByRole('button', { name: 'Show toast' }));
    expect(await screen.findByText('Changes saved')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Open dialog' }));
    expect(screen.getByRole('dialog', { name: 'Invite a teammate' })).toBeInTheDocument();
  });

  it('dashboard shows stats, a table and the sidebar built from the route registry', () => {
    renderAt('/app');
    expect(screen.getByRole('heading', { name: 'Overview', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('Active users')).toBeInTheDocument();
    const nav = screen.getAllByRole('navigation', { name: 'Application' })[0];
    expect(
      within(nav)
        .getAllByRole('link')
        .map((a) => a.textContent),
    ).toEqual(['Overview', 'Settings']);
  });

  it('settings redirects to profile and the appearance page changes the theme', async () => {
    renderAt('/app/settings');
    expect(await screen.findByRole('heading', { name: 'Profile', level: 3 })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Appearance' }));
    await userEvent.click(screen.getByLabelText('Dark'));
    await waitFor(() => expect(document.documentElement).toHaveClass('dark'));
    document.documentElement.classList.remove('dark');
  });

  it('unknown URLs render the not-found page inside the public layout', () => {
    renderAt('/does/not/exist');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
  });
});
