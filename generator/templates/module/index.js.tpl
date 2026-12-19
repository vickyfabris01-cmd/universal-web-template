import { defineModule } from '@core/app/moduleRuntime.jsx';
import manifest from './module.json';

/**
 * Entry point of the __TITLE__ module. The core reads this to register routes, permissions and providers.
 * Keep it in sync with module.json (a test checks the routes and permissions match).
 */
export default defineModule({
  name: manifest.name,
  version: manifest.version,
  dependsOn: Object.keys(manifest.dependencies),
  routes: [],
  permissions: [],
  providers: [],
});
