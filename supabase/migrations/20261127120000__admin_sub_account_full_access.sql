-- 20261127120000__admin_sub_account_full_access.sql
-- Admin gets unrestricted record/edit access to every sub-account group.
--
-- Why:
--   `sub_account_transactions` insert/update (migration 20260630160000) scope
--   every write through `caller_sub_account_ids()` — the sub-account(s) the
--   caller is personally assigned to via `sub_account_users`. System Admin was
--   never auto-assigned, so an Admin who is not individually assigned to a
--   group could read every group (`is_sub_account_overseer()`) but could NOT
--   record or correct a transaction for it — only the assigned Group
--   Financial Secretary could write. Owner decision (Decisions Log
--   2026-11-27): Admin may record/edit any group's ledger without being
--   assigned to every group (e.g. to cover for an absent Group FS).
--
-- Scope: Admin only. Chaplain's access is intentionally unchanged — still no
-- sub-account write access and still no main-ledger write access (PRD §7
-- "Chaplain does not record on the main ledger" stands). The main
-- contributions ledger already includes Admin in `is_contribution_recorder()`
-- (migration 20260628140000), so no change is needed there.

begin;

drop policy if exists sub_account_transactions_insert on public.sub_account_transactions;
create policy sub_account_transactions_insert on public.sub_account_transactions
  for insert
  to authenticated
  with check (
    public.app_role() = 'admin'::public.app_role
    or sub_account_id in (select public.caller_sub_account_ids())
  );

drop policy if exists sub_account_transactions_update on public.sub_account_transactions;
create policy sub_account_transactions_update on public.sub_account_transactions
  for update
  to authenticated
  using (
    public.app_role() = 'admin'::public.app_role
    or sub_account_id in (select public.caller_sub_account_ids())
  )
  with check (
    public.app_role() = 'admin'::public.app_role
    or sub_account_id in (select public.caller_sub_account_ids())
  );

commit;
