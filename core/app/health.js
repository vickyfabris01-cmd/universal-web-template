// @ts-check
import { appConfig } from '../config/app.config.js';

/** Health information for monitors and the /health.json build artifact. */
export function getHealth() {
  return {
    status: 'ok',
    app: appConfig.name,
    core: typeof __CORE_VERSION__ === 'string' ? __CORE_VERSION__ : 'dev',
    builtAt: typeof __BUILD_TIME__ === 'string' ? __BUILD_TIME__ : null,
    env: import.meta.env.MODE,
  };
}
