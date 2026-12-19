import { useEffect } from 'react';
import { appConfig } from '../../config/app.config.js';
import { sanitizeUrl } from '../../security/sanitize.js';

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  const created = !el;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.append(el);
  }
  const previous = created ? null : el.getAttribute('content');
  el.setAttribute('content', content);
  return () => (created ? el.remove() : el.setAttribute('content', previous ?? ''));
}

/** Builds the document title from the config template: pageTitle("Pricing") -> "Pricing | App name". */
export function pageTitle(title, config = appConfig) {
  return title ? config.seo.titleTemplate.replace('%s', title) : config.seo.defaultTitle;
}

/** Sets the title and search/social meta tags for the current page, and restores them on leave. */
export function useDocumentMeta({ title, description, image, url, noindex = false } = {}) {
  useEffect(() => {
    const previousTitle = document.title;
    const resolvedTitle = pageTitle(title);
    const desc = description ?? appConfig.seo.defaultDescription;
    document.title = resolvedTitle;
    const undo = [
      setMeta('name', 'description', desc),
      setMeta('property', 'og:title', resolvedTitle),
      setMeta('property', 'og:description', desc),
      setMeta('property', 'og:type', 'website'),
      setMeta('name', 'twitter:card', image ? 'summary_large_image' : 'summary'),
      noindex && setMeta('name', 'robots', 'noindex, nofollow'),
      image && setMeta('property', 'og:image', sanitizeUrl(image, '')),
      url && setMeta('property', 'og:url', sanitizeUrl(url, '')),
    ].filter(Boolean);
    return () => {
      document.title = previousTitle;
      undo.forEach((fn) => fn());
    };
  }, [title, description, image, url, noindex]);
}

/** Component form of useDocumentMeta. Renders nothing. */
export function SeoMeta(props) {
  useDocumentMeta(props);
  return null;
}
