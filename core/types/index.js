// @ts-check
// Shared JSDoc typedefs for the core.
// Reference them from other files with a typedef import, for example:
//   @typedef {import('@core/types').RouteDef} RouteDef

/**
 * @typedef {object} NavMeta
 * @property {string} label
 * @property {string} [icon]    Icon name from core/ui icons.
 * @property {number} [order]   Lower numbers appear first.
 * @property {string} [group]   Optional section heading in the sidebar.
 * @property {boolean} [end]    Active only on the exact path. Defaults to true for index routes.
 * @property {string} [area]    Which navigation this belongs to, for example "app" or "public".
 */

/**
 * @typedef {object} RouteDef
 * @property {string} [id]                       Lets other modules mount routes under this one.
 * @property {string} [mount]                    Attach this route as a child of the route with this id.
 * @property {string} [path]
 * @property {boolean} [index]
 * @property {any} [element]                      React element to render.
 * @property {() => Promise<any>} [component]     Lazy loader returning a module with a default export.
 * @property {'public'|'protected'|'guest'} [access]  Defaults to "public".
 * @property {string} [permission]                Permission required in addition to access.
 * @property {string} [title]
 * @property {NavMeta} [nav]
 * @property {RouteDef[]} [children]
 */

/**
 * What every module's index.js exports (use defineModule).
 * @typedef {object} ModuleDefinition
 * @property {string} name
 * @property {string} version
 * @property {string[]} [dependsOn]       Module names that must be installed (and are initialised first).
 * @property {RouteDef[]} [routes]
 * @property {{key: string, description: string}[]} [permissions]
 * @property {any[]} [providers]          React components that wrap the app, outermost first.
 * @property {Record<string, any[]>} [slots]  Components for named extension points, for example { headerActions: [UserMenu] }.
 */

export {};
