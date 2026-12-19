// @ts-check
/**
 * Project-level configuration. Each generated project edits this file (or passes overrides
 * to createConfig) to set its identity, brand and enabled features.
 *
 * @typedef {object} AppConfig
 * @property {string} name
 * @property {string} shortName
 * @property {string} description
 * @property {{primary: string, logo: {text: string, src: string|null}}} brand
 * @property {{default: 'light'|'dark'|'system', allowToggle: boolean, storageKey: string}} theme
 * @property {{darkMode: boolean, publicSite: boolean, appShell: boolean}} features
 * @property {{loginPath: string, afterLoginPath: string, forbiddenPath: string}} routing
 * @property {{titleTemplate: string, defaultTitle: string, defaultDescription: string}} seo
 * @property {{email: string}} contact
 * @property {{buckets: Record<string, {provider: string, bucket: string, public?: boolean}>}} storage Named buckets mapped to providers.
 */

/** @type {AppConfig} */
export const defaultConfig = {
  name: 'Universal Web Foundation',
  shortName: 'UWF',
  description: 'A reusable foundation for websites and web applications.',
  brand: { primary: '#1F6F5C', logo: { text: 'UWF', src: null } },
  theme: { default: 'system', allowToggle: true, storageKey: 'uwf-theme' },
  features: { darkMode: true, publicSite: true, appShell: true },
  routing: { loginPath: '/login', afterLoginPath: '/app', forbiddenPath: '/forbidden' },
  seo: {
    titleTemplate: '%s | Universal Web Foundation',
    defaultTitle: 'Universal Web Foundation',
    defaultDescription: 'A reusable foundation for websites and web applications.',
  },
  contact: { email: '' },
  storage: { buckets: {} },
};

const isPlainObject = (/** @type {any} */ v) => v && typeof v === 'object' && !Array.isArray(v);

/** Deep-merges plain objects; arrays and primitives in `override` replace the base value. */
export function deepMerge(base, override) {
  if (!isPlainObject(base) || !isPlainObject(override))
    return override === undefined ? base : override;
  const out = { ...base };
  for (const [key, value] of Object.entries(override)) {
    out[key] =
      isPlainObject(value) && isPlainObject(base[key]) ? deepMerge(base[key], value) : value;
  }
  return out;
}

/** @param {Record<string, any> | null | undefined} [overrides] @returns {AppConfig} */
export function createConfig(overrides) {
  return Object.freeze(deepMerge(defaultConfig, overrides ?? {}));
}

/** The active project configuration. Edit the overrides below in a generated project. */
export const appConfig = createConfig({});

/** @param {keyof AppConfig['features']} name @param {AppConfig} [config] */
export function isFeatureEnabled(name, config = appConfig) {
  return Boolean(config.features[name]);
}
