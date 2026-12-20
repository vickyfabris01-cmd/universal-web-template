// @ts-check
/**
 * Static checks for migration files. They catch the mistakes that leak data, without needing a database:
 *  - every table created must enable row-level security in the same file
 *  - every SECURITY DEFINER function must pin its search_path
 *  - migrations must not disable RLS or grant table access to anon wholesale
 *
 * @param {string} sql @returns {string[]} problems
 */
export function checkMigrationSql(sql) {
  /** @type {string[]} */
  const problems = [];
  const text = sql.replace(/--.*$/gm, '');

  for (const match of text.matchAll(
    /create\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?([a-z_][a-z0-9_]*)/gi,
  )) {
    const table = match[1];
    if (
      !new RegExp(
        `alter\\s+table\\s+(?:public\\.)?${table}\\s+enable\\s+row\\s+level\\s+security`,
        'i',
      ).test(text)
    ) {
      problems.push(`table "${table}" does not enable row-level security.`);
    }
  }

  for (const block of text.split(/(?=create\s+(?:or\s+replace\s+)?function\s)/i)) {
    if (
      /security\s+definer/i.test(block) &&
      !/set\s+search_path\s*=/i.test(block.split(/\$\$[\s\S]*?\$\$/)[0] + block)
    ) {
      const name = /function\s+([\w.]+)/i.exec(block)?.[1] ?? 'unknown';
      problems.push(`function ${name} is SECURITY DEFINER without "set search_path".`);
    }
  }

  if (/disable\s+row\s+level\s+security/i.test(text))
    problems.push('a migration disables row-level security.');
  if (/grant\s+(all|insert|update|delete)\b[^;]*\bto\s+anon\b/i.test(text))
    problems.push('a migration grants write access on tables to anon.');
  return problems;
}
