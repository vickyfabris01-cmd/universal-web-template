import { useState } from 'react';
import { appConfig } from '../../config/app.config.js';
import { rules, validate } from '../../services/validation.js';
import { Button } from '../components/Button.jsx';
import { Accordion } from '../components/navigation.jsx';
import { Alert } from '../components/feedback.jsx';
import { FormField, Input, Textarea } from '../components/forms.jsx';
import { Icon } from '../components/Icon.jsx';
import { Container } from '../layouts/common.jsx';
import { cx } from '../utils/cx.js';

/** A full-width band of a public page with an optional heading. tone: "default" | "muted". */
export function Section({
  id,
  title,
  description,
  tone = 'default',
  align = 'left',
  className,
  children,
}) {
  return (
    <section
      id={id}
      aria-labelledby={title && id ? `${id}-title` : undefined}
      className={cx(
        'py-16 sm:py-20',
        tone === 'muted' && 'border-y border-line bg-surface-muted/60',
        className,
      )}
    >
      <Container>
        {(title || description) && (
          <div className={cx('mb-10 max-w-2xl', align === 'center' && 'mx-auto text-center')}>
            {title && (
              <h2 id={id ? `${id}-title` : undefined} className="text-3xl font-semibold text-fg">
                {title}
              </h2>
            )}
            {description && <p className="mt-3 text-lg text-fg-muted">{description}</p>}
          </div>
        )}
        {children}
      </Container>
    </section>
  );
}

/** Opening section: `title` is the page's h1. `aside` sits beside the text on large screens. */
export function Hero({ title, subtitle, actions, aside, className }) {
  return (
    <section className={cx('py-16 sm:py-24', className)}>
      <Container className={cx('grid items-center gap-12', aside && 'lg:grid-cols-2')}>
        <div>
          <h1 className="max-w-3xl text-4xl font-semibold leading-[1.1] text-fg sm:text-5xl">
            {title}
          </h1>
          {subtitle && <p className="mt-5 max-w-xl text-lg text-fg-muted">{subtitle}</p>}
          {actions && <div className="mt-8 flex flex-wrap gap-3">{actions}</div>}
        </div>
        {aside && <div>{aside}</div>}
      </Container>
    </section>
  );
}

/** Features, services or products. items: [{ title, description, icon? }] */
export function FeatureGrid({ items, columns = 3, className }) {
  const cols = {
    2: 'sm:grid-cols-2',
    3: 'sm:grid-cols-2 lg:grid-cols-3',
    4: 'sm:grid-cols-2 lg:grid-cols-4',
  };
  return (
    <ul className={cx('grid gap-x-8 gap-y-10', cols[columns], className)}>
      {items.map((item) => (
        <li key={item.title}>
          {item.icon && (
            <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-control bg-brand-100 text-brand-800 dark:bg-brand-900 dark:text-brand-100">
              <Icon name={item.icon} />
            </span>
          )}
          <h3 className="text-base font-semibold text-fg">{item.title}</h3>
          <p className="mt-1.5 text-sm text-fg-muted">{item.description}</p>
        </li>
      ))}
    </ul>
  );
}

/** About text with optional supporting facts. stats: [{ value, label }] */
export function AboutSection({ title = 'About us', children, stats = [], id = 'about' }) {
  return (
    <Section id={id} title={title}>
      <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div className="max-w-prose space-y-4 text-fg-muted">{children}</div>
        {stats.length > 0 && (
          <dl className="grid grid-cols-2 gap-6 self-start">
            {stats.map((s) => (
              <div key={s.label} className="border-t border-line pt-3">
                <dt className="text-sm text-fg-muted">{s.label}</dt>
                <dd className="mt-1 text-2xl font-semibold text-fg">{s.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </Section>
  );
}

/** items: [{ quote, name, role? }] */
export function Testimonials({ items }) {
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {items.map((t) => (
        <figure
          key={t.name}
          className="flex flex-col justify-between rounded-panel border border-line bg-surface p-6"
        >
          <blockquote className="text-fg">“{t.quote}”</blockquote>
          <figcaption className="mt-5 text-sm">
            <span className="font-medium text-fg">{t.name}</span>
            {t.role && <span className="text-fg-muted">, {t.role}</span>}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/** items: [{ id, question, answer }] */
export function FaqList({ items }) {
  return (
    <Accordion
      className="max-w-3xl"
      items={items.map((f) => ({ id: f.id, title: f.question, content: f.answer }))}
    />
  );
}

const contactSchema = {
  name: [rules.required('Enter your name.')],
  email: [rules.required('Enter your email address.'), rules.email()],
  message: [
    rules.required('Write a short message.'),
    rules.minLength(10, 'Use at least 10 characters so we can help.'),
  ],
};

/**
 * Contact form with validation. `onSubmit(values)` should send the message (the Contact Management
 * module provides a ready-made handler). It may throw; the error text is shown to the visitor.
 */
export function ContactForm({ onSubmit }) {
  const [values, setValues] = useState({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ state: 'idle' });

  const set = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    const result = validate(values, contactSchema);
    setErrors(result.errors);
    if (!result.valid) return;
    setStatus({ state: 'sending' });
    try {
      await onSubmit?.(values);
      setStatus({ state: 'sent' });
      setValues({ name: '', email: '', message: '' });
    } catch (error) {
      setStatus({
        state: 'error',
        message: error?.userMessage ?? 'We could not send your message. Please try again.',
      });
    }
  }

  if (status.state === 'sent') {
    return (
      <Alert tone="success" title="Message sent">
        Thanks for getting in touch. We will reply by email.
      </Alert>
    );
  }
  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {status.state === 'error' && (
        <Alert tone="danger" title="Message not sent">
          {status.message}
        </Alert>
      )}
      <FormField label="Name" error={errors.name} required>
        <Input value={values.name} onChange={set('name')} autoComplete="name" />
      </FormField>
      <FormField label="Email" error={errors.email} required>
        <Input type="email" value={values.email} onChange={set('email')} autoComplete="email" />
      </FormField>
      <FormField label="Message" error={errors.message} required>
        <Textarea value={values.message} onChange={set('message')} />
      </FormField>
      <Button type="submit" loading={status.state === 'sending'}>
        Send message
      </Button>
    </form>
  );
}

export function ContactSection({
  title = 'Get in touch',
  description = 'Tell us what you need and we will reply by email.',
  onSubmit,
  id = 'contact',
}) {
  return (
    <Section id={id} title={title} description={description} tone="muted">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
        <div className="text-sm text-fg-muted">
          {appConfig.contact.email ? (
            <p>
              Prefer email? Write to{' '}
              <a
                className="text-brand-700 underline underline-offset-4 dark:text-brand-300"
                href={`mailto:${appConfig.contact.email}`}
              >
                {appConfig.contact.email}
              </a>
              .
            </p>
          ) : null}
        </div>
        <ContactForm onSubmit={onSubmit} />
      </div>
    </Section>
  );
}

/** Long-form reading layout for blog posts and legal pages. Put body content in children (plain HTML elements). */
export function ArticleLayout({ title, meta, children }) {
  return (
    <article>
      <Container size="md" className="py-14">
        <header className="mb-10">
          <h1 className="text-4xl font-semibold leading-tight text-fg">{title}</h1>
          {meta && <p className="mt-3 text-sm text-fg-muted">{meta}</p>}
        </header>
        <div className="prose-lite">{children}</div>
      </Container>
    </article>
  );
}
