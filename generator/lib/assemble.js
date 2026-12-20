// @ts-check
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { collectMigrations, toSupabaseFiles } from './migrations.js';
import { discoverModules } from './registry.js';
import { resolveOrThrow } from './resolve.js';

export const GENERATOR_VERSION = '0.1.0';

/** Files and folders copied from the master repository into every generated project. */
const COPY_ITEMS = [
  'core',
  'adapters',
  'public',
  'index.html',
  'vite.config.js',
  'tailwind.config.js',
  'postcss.config.js',
  'eslint.config.js',
  'tsconfig.json',
  '.editorconfig',
  '.prettierrc.json',
  '.prettierignore',
  '.gitignore',
  '.nvmrc',
];
const DOCS = [
  'core.md',
  'design-system.md',
  'adapters.md',
  'modules.md',
  'conventions.md',
  'setup.md',
];
const SKIP = new Set(['node_modules', 'dist', '.env', '.DS_Store', '.gitkeep']);

/** "Riverside School" -> "riverside-school" @param {string} text */
export const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'app';

/** "Riverside School" -> "RS"; one word -> first three letters. @param {string} name */
export function shortNameOf(name) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return (
    words.length > 1
      ? words
          .map((w) => w[0])
          .join('')
          .slice(0, 3)
      : (words[0] ?? 'APP').slice(0, 3)
  ).toUpperCase();
}

/** @param {string} from @param {string} to @param {(name: string, full: string) => boolean} [filter] */
function copyTree(from, to, filter = () => true) {
  cpSync(from, to, {
    recursive: true,
    filter: (src) => !SKIP.has(path.basename(src)) && filter(path.basename(src), src),
  });
}

/**
 * Creates a new, independent project from the master template.
 *
 * @param {object} options
 * @param {string} options.masterRoot
 * @param {string} options.dest                  Must not exist, or be empty
 * @param {string} options.name                  Project name, for example "Riverside School"
 * @param {string[]} [options.modules]
 * @param {string} [options.description]
 * @param {string} [options.primaryColor]        Hex brand colour
 * @param {boolean} [options.git]                Initialise a Git repository (default true)
 * @param {Date} [options.now]
 */
export function assembleProject({
  masterRoot,
  dest,
  name,
  modules = [],
  description,
  primaryColor = '#1F6F5C',
  git = true,
  now = new Date(),
}) {
  const coreManifest = JSON.parse(readFileSync(path.join(masterRoot, 'core', 'core.json'), 'utf8'));
  const { modules: available, problems } = discoverModules(path.join(masterRoot, 'modules'));
  if (problems.length)
    throw new Error(`The master repository has module problems:\n- ${problems.join('\n- ')}`);

  const resolution = resolveOrThrow(modules, available, { coreVersion: coreManifest.version });
  const chosen = resolution.order.map(
    (n) => /** @type {import('./registry.js').ModuleInfo} */ (available.get(n)),
  );

  if (existsSync(dest) && readdirSync(dest).length > 0)
    throw new Error(`Destination ${dest} already exists and is not empty.`);
  mkdirSync(dest, { recursive: true });

  const slug = slugify(name);
  const shortName = shortNameOf(name);
  const themeKey = `${slug}-theme`;
  const desc = description ?? `${name} web application.`;

  // 1. Core, adapters and tooling
  for (const item of COPY_ITEMS) {
    const from = path.join(masterRoot, item);
    if (existsSync(from)) copyTree(from, path.join(dest, item));
  }
  mkdirSync(path.join(dest, 'tests'), { recursive: true });
  copyTree(path.join(masterRoot, 'tests', 'setup.js'), path.join(dest, 'tests', 'setup.js'));
  for (const dir of ['core', 'adapters']) {
    const from = path.join(masterRoot, 'tests', dir);
    if (existsSync(from))
      copyTree(from, path.join(dest, 'tests', dir), (file) => file !== 'repo-structure.test.js');
  }
  copyTree(
    path.join(masterRoot, 'scripts'),
    path.join(dest, 'scripts'),
    (file) => file !== 'new-module.mjs',
  );
  mkdirSync(path.join(dest, 'docs'), { recursive: true });
  for (const doc of DOCS)
    if (existsSync(path.join(masterRoot, 'docs', doc)))
      copyTree(path.join(masterRoot, 'docs', doc), path.join(dest, 'docs', doc));
  // Module tests validate their manifest with these files, so they travel with the project.
  mkdirSync(path.join(dest, 'generator', 'lib'), { recursive: true });
  for (const f of ['manifest.js', 'semver.js', 'contract.js'])
    copyTree(path.join(masterRoot, 'generator', 'lib', f), path.join(dest, 'generator', 'lib', f));

  // 2. Selected modules (with their own tests and docs)
  for (const mod of chosen) copyTree(mod.dir, path.join(dest, 'modules', mod.name));
  if (chosen.length === 0) mkdirSync(path.join(dest, 'modules'), { recursive: true });

  // 3. Brand and identity
  const configPath = path.join(dest, 'core', 'config', 'app.config.js');
  const overrides = {
    name,
    shortName,
    description: desc,
    brand: { primary: primaryColor, logo: { text: shortName } },
    theme: { storageKey: themeKey },
    seo: { titleTemplate: `%s | ${name}`, defaultTitle: name, defaultDescription: desc },
  };
  const configSource = readFileSync(configPath, 'utf8');
  if (!configSource.includes('export const appConfig = createConfig({});'))
    throw new Error('Could not find the appConfig line to customise in core/config/app.config.js.');
  writeFileSync(
    configPath,
    configSource.replace(
      'export const appConfig = createConfig({});',
      `export const appConfig = createConfig(${JSON.stringify(overrides, null, 2)});`,
    ),
  );

  const htmlPath = path.join(dest, 'index.html');
  writeFileSync(
    htmlPath,
    readFileSync(htmlPath, 'utf8')
      .replace(
        '<title>Universal Web Foundation</title>',
        `<title>${name.replace(/[<>&]/g, '')}</title>`,
      )
      .replace(/uwf-theme/g, themeKey)
      .replace('#1f6f5c', primaryColor.toLowerCase()),
  );
  const faviconPath = path.join(dest, 'public', 'favicon.svg');
  writeFileSync(faviconPath, readFileSync(faviconPath, 'utf8').replace('#1F6F5C', primaryColor));

  // 4. package.json
  const pkg = JSON.parse(readFileSync(path.join(masterRoot, 'package.json'), 'utf8'));
  pkg.name = slug;
  pkg.version = '0.1.0';
  pkg.description = desc;
  delete pkg.scripts['new:module'];
  delete pkg.scripts.generate;
  for (const mod of chosen) Object.assign(pkg.dependencies, mod.manifest.packages);
  pkg.dependencies = Object.fromEntries(
    Object.entries(pkg.dependencies).sort(([a], [b]) => a.localeCompare(b)),
  );
  writeFileSync(path.join(dest, 'package.json'), `${JSON.stringify(pkg, null, 2)}\n`);

  // 5. Environment example
  let env = readFileSync(path.join(masterRoot, '.env.example'), 'utf8').trimEnd();
  for (const mod of chosen) {
    if (mod.manifest.env.length === 0) continue;
    env += `\n\n# ${mod.name}`;
    for (const e of mod.manifest.env)
      env += `\n# ${e.description}${e.required ? ' (required)' : ''}\n${e.key}=`;
  }
  writeFileSync(path.join(dest, '.env.example'), `${env}\n`);

  // 6. Database migrations in dependency order
  const coreMigrationsDir = path.join(masterRoot, 'core', 'database', 'migrations');
  const coreFiles = readdirSync(coreMigrationsDir).filter((f) => f.endsWith('.sql'));
  const migrations = collectMigrations({ coreMigrationsDir, coreFiles, modules: chosen });
  const migrationFiles = toSupabaseFiles(migrations, now);
  mkdirSync(path.join(dest, 'supabase', 'migrations'), { recursive: true });
  for (const f of migrationFiles)
    writeFileSync(path.join(dest, 'supabase', 'migrations', f.fileName), f.sql);

  // 7. Record of what was built (reference only; there is no update mechanism)
  const record = {
    generator: GENERATOR_VERSION,
    core: coreManifest.version,
    project: { name, description: desc },
    createdAt: now.toISOString(),
    modules: chosen.map((m) => ({
      name: m.name,
      version: m.manifest.version,
      addedAsDependencyOf: resolution.added.find((a) => a.name === m.name)?.requiredBy ?? null,
    })),
    migrations: migrationFiles.map((f) => f.fileName),
  };
  writeFileSync(path.join(dest, 'uwf.manifest.json'), `${JSON.stringify(record, null, 2)}\n`);

  // 8. Project README
  const setupSteps = chosen.flatMap((m) => m.manifest.setup.map((s) => `- **${m.name}:** ${s}`));
  writeFileSync(
    path.join(dest, 'README.md'),
    [
      `# ${name}`,
      '',
      desc,
      '',
      `Generated from Universal Web Foundation (core ${coreManifest.version}). This project is independent: it has no link back to the template.`,
      '',
      '## Run it',
      '```bash',
      'bash scripts/setup.sh',
      'npm run dev',
      '```',
      '',
      '## Modules',
      ...(chosen.length
        ? chosen.map((m) => `- ${m.name} ${m.manifest.version}: ${m.manifest.description}`)
        : ['None selected (core and design system only).']),
      '',
      '## Database',
      'Apply the migrations in `supabase/migrations/` in file order (they are already sorted by module dependency):',
      '```bash',
      'supabase db push',
      '```',
      '',
      ...(setupSteps.length ? ['## Setup steps', ...setupSteps, ''] : []),
      '## Documentation',
      'See `docs/`. `uwf.manifest.json` records the versions this project was built from.',
      '',
    ].join('\n'),
  );

  // 9. Git
  let gitInitialised = false;
  if (git) {
    try {
      const run = (/** @type {string[]} */ args) =>
        execFileSync('git', args, { cwd: dest, stdio: 'ignore' });
      run(['init', '-b', 'main']);
      run(['add', '-A']);
      run([
        '-c',
        'user.name=Universal Web Foundation',
        '-c',
        'user.email=dev@localhost',
        'commit',
        '-m',
        `Initial project from Universal Web Foundation core ${coreManifest.version}`,
      ]);
      gitInitialised = true;
    } catch {
      gitInitialised = false;
    }
  }

  return { dest, record, resolution, gitInitialised };
}

/** Removes a generated project directory (used by tests). @param {string} dir */
export function removeProject(dir) {
  rmSync(dir, { recursive: true, force: true });
}
