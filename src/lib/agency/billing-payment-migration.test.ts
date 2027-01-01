import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const migrationsDir = join(process.cwd(), 'supabase', 'migrations');

const migrations = readdirSync(migrationsDir)
  .filter((name) => name.endsWith('.sql'))
  .sort()
  .map((name) => ({ name, sql: readFileSync(join(migrationsDir, name), 'utf8') }));

function latestDefinition(functionName: string): { name: string; sql: string; body: string } {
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

describe('record_billing_payment race migration', () => {
  it('locks the billing row before reading its period_end', () => {
    const { body } = latestDefinition('record_billing_payment');
    const lockIndex = body.search(/FOR\s+UPDATE/i);
    const readIndex = body.search(/v_billing\.period_end/i);
    expect(lockIndex).toBeGreaterThan(-1);
    expect(readIndex).toBeGreaterThan(lockIndex);
  });

  it('computes the default period end inside SQL from p_months', () => {
    const { sql, body } = latestDefinition('record_billing_payment');
    expect(sql).toMatch(/p_months\s+INTEGER/i);
    expect(body).toMatch(/make_interval\s*\(\s*months\s*=>\s*\w+\s*\)/i);
    expect(body).toMatch(/p_period_end\s+IS\s+NOT\s+NULL/i);
  });

  it('drops the old caller-computed overload', () => {
    const { sql } = latestDefinition('record_billing_payment');
    expect(sql).toMatch(
      /DROP\s+FUNCTION\s+IF\s+EXISTS\s+public\.record_billing_payment\(\s*UUID,\s*NUMERIC,\s*TEXT,\s*TEXT,\s*TEXT,\s*TEXT,\s*TIMESTAMPTZ,\s*TIMESTAMPTZ,\s*TIMESTAMPTZ,\s*UUID\s*\)/i,
    );
  });
});
