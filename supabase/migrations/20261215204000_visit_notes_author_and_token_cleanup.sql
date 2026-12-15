-- Follow-up for databases that already ran the earlier visit-note and token migrations.
-- Only the note's author can delete it.
-- Duplicate token rows keep the latest updated_at, then created_at.
-- Plaintext Outlook tokens are cleared so they are not treated as connected.

drop policy if exists visit_notes_delete on public.visit_notes;
create policy visit_notes_delete on public.visit_notes
  for delete to authenticated
  using (
    author_id = (select auth.uid())
    and public.has_profile_unlock()
    and (public.is_platform_owner() or public.workspace_role(workspace_id) is not null)
  );

delete from public.user_tokens a
using public.user_tokens b
where a.user_id is not null
  and a.user_id = b.user_id
  and a.ctid <> b.ctid
  and (
    coalesce(a.updated_at, a.created_at, '-infinity'::timestamptz)
      < coalesce(b.updated_at, b.created_at, '-infinity'::timestamptz)
    or (
      coalesce(a.updated_at, a.created_at, '-infinity'::timestamptz)
        = coalesce(b.updated_at, b.created_at, '-infinity'::timestamptz)
      and a.ctid < b.ctid
    )
  );

update public.user_tokens
set access_token = null,
    refresh_token = null,
    account_email = null,
    scopes = null,
    updated_at = now()
where access_token is not null
  and access_token not like 'v1.%';
