# Design system (Phase 3)

Import everything from `@core/ui`. Pages and modules never use raw colours; they use the semantic tokens below, so brand and dark mode apply everywhere.

## Tokens

Defined in `core/ui/styles/index.css` (values) and `tailwind.config.js` (class names). Colours are RGB triplets so opacity works (`bg-brand-600/10`).

| Token classes                                      | Use                                   |
| -------------------------------------------------- | ------------------------------------- |
| `bg-bg`, `bg-surface`, `bg-surface-muted`          | Page, cards and inputs, subtle fills  |
| `border-line`, `border-line-strong`                | Dividers, input borders               |
| `text-fg`, `text-fg-muted`, `text-fg-subtle`       | Primary, secondary, hint text         |
| `brand-50` to `brand-950`                          | Brand scale (`brand-600` is the base) |
| `success`, `warning`, `danger`, `info` (+ `-soft`) | Status colours                        |
| `rounded-control`, `rounded-panel`                 | Radius for controls and panels        |
| `shadow-panel`, `shadow-overlay`                   | Cards, dialogs                        |

Text colours meet WCAG AA on their surfaces in both themes. Focus rings, reduced-motion handling and a skip link are built in.

## Branding a project

Edit `core/config/app.config.js` (or pass overrides to `createConfig`):

- `brand.primary`: one hex colour. `ThemeProvider` generates the 50-950 scale at runtime (`generatePalette`).
- `brand.logo`: `{ text, src }`. Use `src` for an image logo.
- `theme`: default mode (`light`, `dark`, `system`), whether visitors may toggle, and the storage key.
- `features.darkMode: false` forces light.
- Fonts: set `--font-sans` and `--font-display` in `core/ui/styles/index.css` (and load the font in `index.html`). The default is the system font stack, so nothing is downloaded.

## Components

| Group       | Components                                                                                                                |
| ----------- | ------------------------------------------------------------------------------------------------------------------------- |
| Actions     | `Button`, `ButtonGroup`, `LinkButton`, `buttonClasses`                                                                    |
| Forms       | `FormField`, `Input`, `Textarea`, `Select`, `Checkbox`, `RadioGroup`, `Switch`                                            |
| Feedback    | `Alert`, `Badge`, `Skeleton`, `Spinner`, `EmptyState`, `ToastProvider` + `useToast`                                       |
| Overlays    | `Modal`, `ConfirmDialog`                                                                                                  |
| Containers  | `Card` (+ Header, Body, Footer)                                                                                           |
| Navigation  | `Tabs`, `Accordion`, `Pagination`, `Breadcrumbs`, `Sidebar`                                                               |
| Data        | `DataTable` (sorting, loading, empty), `Table`, `SearchInput`, `FilterBar`, `Avatar`                                      |
| Layouts     | `PublicLayout`, `AppShell`, `AuthLayout`, `SettingsLayout`, `PageHeader`, `ProfileHeader`, `Container`                    |
| Public site | `Hero`, `Section`, `FeatureGrid`, `AboutSection`, `Testimonials`, `FaqList`, `ContactSection`, `ArticleLayout`, `SeoMeta` |
| App         | `StatCard`, `ActivityList`                                                                                                |
| Theme       | `ThemeProvider`, `useTheme`, `ThemeToggle`                                                                                |

See them all running at `/components` (the showcase page) in light and dark.

## Conventions

- Forms: wrap each control in `FormField`; it wires label, hint, error and `required` for assistive technology.
- Writing: sentence case; buttons name the action ("Save changes", "Delete invoice"); errors say what happened and what to do; empty states say what to do next.
- One `h1` per page. Dialogs are labelled and trap focus; toasts are announced politely, urgent alerts immediately.
- Responsive: mobile first. Tables scroll inside their container, the sidebar becomes a drawer below `lg`.
- Navigation menus come from `routeRegistry.navigation('app')`, so modules add themselves by registering routes with a `nav` entry.
- Add icons in `core/ui/components/Icon.jsx`; avoid adding an icon library to the core.

## Using the shells

```jsx
// Public website
{ path: '/', element: <PublicLayout navItems={[...]} action={{ label: 'Sign in', to: '/login' }} />, children: [...] }

// Signed-in application
{ path: '/app', access: 'protected', element: <AppShell navItems={routeRegistry.navigation('app')} />, children: [...] }
```
