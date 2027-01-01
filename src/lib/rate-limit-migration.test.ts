import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const migrationsDir = join(process.cwd(), 'supabase', 'migrations');
const migrations = readdirSync(migrationsDir)
  .filter((name) => name.endsWith('.sql'))
  .sort()
  .map((name) => ({
    name,
    sql: readFileSync(join(migrationsDir, name), 'utf8'),
  }));

function latestDefinition(functionName: string) {
  const header = new RegExp(
    `create\\s+or\\s+replace\\s+function\\s+(?:public\\.)?${functionName}\\s*\\(`,
    'i',
  );
  const file = migrations.filter(({ sql }) => header.test(sql)).at(-1);
  if (!file) throw new Error(`${functionName} is not defined in any migration`);
  const start = file.sql.search(header);
  const bodyStart = file.sql.indexOf('$$', start);
  const bodyEnd = file.sql.indexOf('$$', bodyStart + 2);
  return {
    name: file.name,
    sql: file.sql,
    body: file.sql.slice(bodyStart + 2, bodyEnd),
  };
}

describe('shared rate limit migration', () => {
  it('creates a private rate_limit_buckets table with RLS', () => {
    const { sql } = latestDefinition('check_rate_limit');
    expect(sql).toMatch(
      /CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+public\.rate_limit_buckets/i,
    );
    expect(sql).toMatch(
      /ALTER\s+TABLE\s+public\.rate_limit_buckets\s+ENABLE\s+ROW\s+LEVEL\s+SECURITY/i,
    );
    expect(sql).toMatch(
      /REVOKE\s+ALL\s+ON\s+TABLE\s+public\.rate_limit_buckets\s+FROM\s+PUBLIC,\s*anon,\s*authenticated/i,
    );
  });

  it('increments buckets atomically with an upsert', () => {
    const { body } = latestDefinition('check_rate_limit');
    expect(body).toMatch(
      /INSERT\s+INTO\s+public\.rate_limit_buckets[\s\S]*ON\s+CONFLICT\s*\(\s*key\s*\)\s*DO\s+UPDATE/i,
    );
    expect(body).toMatch(/reset_at\s*<=\s*v_now/i);
  });

  it('is a service-role-only security definer function', () => {
    const { sql } = latestDefinition('check_rate_limit');
    expect(sql).toMatch(/SECURITY\s+DEFINER/i);
    expect(sql).toMatch(
      /REVOKE\s+ALL\s+ON\s+FUNCTION\s+public\.check_rate_limit\(\s*TEXT,\s*INTEGER,\s*INTEGER\s*\)\s+FROM\s+PUBLIC,\s*anon,\s*authenticated/i,
    );
    expect(sql).toMatch(
      /GRANT\s+EXECUTE\s+ON\s+FUNCTION\s+public\.check_rate_limit\(\s*TEXT,\s*INTEGER,\s*INTEGER\s*\)\s+TO\s+service_role/i,
    );
  });
});
