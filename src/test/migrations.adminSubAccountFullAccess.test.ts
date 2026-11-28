import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * File-level guards for the Admin sub-account full-access follow-up migration
 * (`*admin_sub_account_full_access*.sql`). Same rationale as the other
 * migration parse tests: a fast TDD signal that the committed SQL contains
 * every required object before the cloud `supabase db push`.
 *
 * References:
 *   * Decisions Log 2026-11-27 — Admin may record/edit any sub-account group,
 *     not only groups they are personally assigned to via `sub_account_users`.
 *     Chaplain's access is unchanged.
 */

const migrationsDir = path.resolve(__dirname, '../../supabase/migrations');

function loadMigration(fragment: string): string {
  const files = readdirSync(migrationsDir).filter((f) => f.endsWith('.sql'));
  const match = files.find((f) => f.includes(fragment));
  if (!match) {
    throw new Error(
      `No "*${fragment}*.sql" file under supabase/migrations/. Found: ${files.join(', ') || '(empty)'}`,
    );
  }
  return readFileSync(path.join(migrationsDir, match), 'utf8').toLowerCase();
}

describe('migration — admin sub-account full access', () => {
  const sql = () => loadMigration('admin_sub_account_full_access');

  it('widens the insert policy with an admin bypass', () => {
    const s = sql();
    expect(s).toMatch(/create policy sub_account_transactions_insert/);
    expect(s).toMatch(/with check\s*\(\s*public\.app_role\(\) = 'admin'::public\.app_role/);
  });

  it('widens the update policy with an admin bypass on both using + with check', () => {
    const s = sql();
    const idx = s.indexOf('create policy sub_account_transactions_update');
    expect(idx).toBeGreaterThan(-1);
    const clause = s.slice(idx);
    expect(clause).toMatch(/using\s*\(\s*public\.app_role\(\) = 'admin'::public\.app_role/);
    expect(clause).toMatch(/with check\s*\(\s*public\.app_role\(\) = 'admin'::public\.app_role/);
  });

  it('keeps the existing assignment fallback so Group FS access is unchanged', () => {
    const s = sql();
    expect(s).toMatch(/or sub_account_id in \(select public\.caller_sub_account_ids\(\)\)/);
  });
});
