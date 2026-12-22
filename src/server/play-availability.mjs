import 'server-only';
import { getPool } from '../../db/pool.mjs';

// Existing installs may have the Lab schema but not db/verified.sql. That
// migration enables RLS without client policies and expects a table owner.
// Probe the runtime role without reading reports or creating test records.
export async function playAvailability() {
  try {
    const { rows: [row] } = await getPool().query(`
      SELECT
        has_table_privilege(packs, 'SELECT') AND has_table_privilege(packs, 'INSERT')
          AND has_table_privilege(packs, 'UPDATE') AND has_table_privilege(packs, 'DELETE')
          AND NOT row_security_active(packs) AS verified,
        has_table_privilege(reports, 'SELECT') AND has_table_privilege(reports, 'INSERT')
          AND NOT row_security_active(reports) AS reporting
      FROM (SELECT to_regclass('public.verified_packs') AS packs,
                   to_regclass('public.question_reports') AS reports) AS storage
      WHERE current_setting('transaction_read_only') = 'off'
    `);
    return { verified: row?.verified === true, reporting: row?.reporting === true };
  } catch {
    // Optional controls must never prevent a regular round or an answer reveal.
    return { verified: false, reporting: false };
  }
}
