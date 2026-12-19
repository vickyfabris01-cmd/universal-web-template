import {
  AboutSection,
  Card,
  ContactSection,
  FaqList,
  FeatureGrid,
  Hero,
  LinkButton,
  Section,
  SeoMeta,
  Testimonials,
  useToast,
} from '../../ui/index.js';

const features = [
  {
    icon: 'settings',
    title: 'One config file',
    description:
      'Name, brand colour, features and routes live in app.config.js. Change them once and every screen follows.',
  },
  {
    icon: 'users',
    title: 'Roles, not assumptions',
    description:
      'Access rules are data. A school and a rental app can use the same module with different roles.',
  },
  {
    icon: 'file',
    title: 'Supabase, used directly',
    description:
      'Database and sign-in are not hidden behind layers. Row-level security is the real access boundary.',
  },
  {
    icon: 'inbox',
    title: 'Swap what varies',
    description:
      'Payments, email and file storage sit behind small adapters, so each project picks its own providers.',
  },
  {
    icon: 'dashboard',
    title: 'Public site and app shell',
    description:
      'Marketing pages and signed-in dashboards share one design system, in light and dark.',
  },
  {
    icon: 'check-circle',
    title: 'Tested before reuse',
    description:
      'Every core piece ships with unit and component tests, so a fresh project starts on solid ground.',
  },
];

const faqs = [
  {
    id: 'what',
    question: 'What is generated for a new project?',
    answer:
      'A fresh repository with the core, the modules you selected, their database migrations in dependency order and the configuration they need.',
  },
  {
    id: 'updates',
    question: 'Do generated projects receive template updates?',
    answer:
      'No. The generator is a one-way starting point. Each project owns its code from the first commit.',
  },
  {
    id: 'lang',
    question: 'Which languages does the interface support?',
    answer: 'English only. Keeping a single language keeps the foundation simple.',
  },
];

const structure = `core/        app, config, routing,
             services, security, ui
modules/     authentication, payments,
             booking, inventory ...
adapters/    payments, email, storage
generator/   assembles a new project`;

export function HomePage() {
  const toast = useToast();
  return (
    <>
      <SeoMeta title="Home" />
      <Hero
        title="Start the next project on solid ground."
        subtitle="A tested core, a design system and optional modules, assembled into a new independent app in minutes instead of weeks."
        actions={
          <>
            <LinkButton to="/app">Open the dashboard</LinkButton>
            <LinkButton to="/components" variant="secondary">
              Browse components
            </LinkButton>
          </>
        }
        aside={
          <Card className="p-6">
            <p className="text-sm font-medium text-fg">What you get</p>
            <pre className="mt-3 overflow-x-auto text-sm leading-6 text-fg-muted">{structure}</pre>
          </Card>
        }
      />
      <Section
        id="features"
        title="Built for repeat use"
        description="Everything a project needs before the first business rule is written."
      >
        <FeatureGrid items={features} />
      </Section>
      <AboutSection
        stats={[
          { value: '31', label: 'planned modules' },
          { value: '3', label: 'swappable adapters' },
        ]}
      >
        <p>
          Most projects need the same plumbing: sign-in, permissions, files, notifications, payments
          and reports. This foundation builds that plumbing once and keeps it tested.
        </p>
        <p>
          What differs between projects, such as roles, workflows and wording, stays configurable.
        </p>
      </AboutSection>
      <Section id="proof" title="What teams say" tone="muted">
        <Testimonials
          items={[
            {
              quote: 'We went from an empty folder to a working admin area in an afternoon.',
              name: 'Wanjiru K.',
              role: 'Product developer',
            },
            {
              quote: 'Roles and permissions were already there, so we only had to name our own.',
              name: 'Brian O.',
              role: 'Property manager',
            },
            {
              quote: 'Dark mode and mobile layouts worked from day one.',
              name: 'Amina S.',
              role: 'School administrator',
            },
          ]}
        />
      </Section>
      <Section id="faq" title="Questions">
        <FaqList items={faqs} />
      </Section>
      <ContactSection
        onSubmit={async () =>
          toast({
            title: 'Demo only',
            description: 'Connect the Contact Management module to store messages.',
            tone: 'info',
          })
        }
      />
    </>
  );
}
