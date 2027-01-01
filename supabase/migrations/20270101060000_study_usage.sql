-- Daily counters for the public study page.
-- Service role only. Anonymous and signed-in clients cannot read or write these rows.
-- Safe to run more than once.

create table if not exists public.study_usage (
  day date not null,
  scope text not null check (scope in ('site', 'cookie', 'ip')),
  subject text not null,
  plans integer not null default 0 check (plans >= 0),
  narrations integer not null default 0 check (narrations >= 0),
  last_request_at timestamptz,
  primary key (day, scope, subject)
);

alter table public.study_usage enable row level security;

revoke all on public.study_usage from public, anon, authenticated;
grant all on public.study_usage to service_role;

create or replace function public.study_usage_consume(
  p_day date,
  p_cookie text,
  p_ip text,
  p_kind text,
  p_now timestamptz,
  p_burst_seconds integer,
  p_visitor_plan_limit integer,
  p_visitor_narration_limit integer,
  p_site_plan_limit integer,
  p_site_narration_limit integer
) returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  site_row public.study_usage%rowtype;
  cookie_row public.study_usage%rowtype;
  ip_row public.study_usage%rowtype;
  visitor_limit integer;
  site_limit integer;
  site_count integer;
  cookie_count integer;
  ip_count integer;
begin
  if p_kind not in ('plan', 'narration') then
    return jsonb_build_object('ok', false, 'reason', 'unavailable');
  end if;
  if p_cookie is null or length(p_cookie) < 8 or p_ip is null or length(p_ip) < 8 then
    return jsonb_build_object('ok', false, 'reason', 'unavailable');
  end if;

  visitor_limit := case when p_kind = 'plan' then p_visitor_plan_limit else p_visitor_narration_limit end;
  site_limit := case when p_kind = 'plan' then p_site_plan_limit else p_site_narration_limit end;

  insert into public.study_usage (day, scope, subject)
  values (p_day, 'site', 'site'), (p_day, 'cookie', p_cookie), (p_day, 'ip', p_ip)
  on conflict (day, scope, subject) do nothing;

  select * into site_row from public.study_usage where day = p_day and scope = 'site' and subject = 'site' for update;
  select * into cookie_row from public.study_usage where day = p_day and scope = 'cookie' and subject = p_cookie for update;
  select * into ip_row from public.study_usage where day = p_day and scope = 'ip' and subject = p_ip for update;

  if cookie_row.last_request_at is not null and p_now < cookie_row.last_request_at + make_interval(secs => p_burst_seconds) then
    return jsonb_build_object('ok', false, 'reason', 'burst');
  end if;
  if ip_row.last_request_at is not null and p_now < ip_row.last_request_at + make_interval(secs => p_burst_seconds) then
    return jsonb_build_object('ok', false, 'reason', 'burst');
  end if;

  site_count := case when p_kind = 'plan' then site_row.plans else site_row.narrations end;
  cookie_count := case when p_kind = 'plan' then cookie_row.plans else cookie_row.narrations end;
  ip_count := case when p_kind = 'plan' then ip_row.plans else ip_row.narrations end;

  if site_count >= site_limit or cookie_count >= visitor_limit or ip_count >= visitor_limit then
    return jsonb_build_object('ok', false, 'reason', 'limit');
  end if;

  update public.study_usage
    set plans = plans + case when p_kind = 'plan' then 1 else 0 end,
        narrations = narrations + case when p_kind = 'narration' then 1 else 0 end,
        last_request_at = p_now
    where day = p_day and (
      (scope = 'site' and subject = 'site')
      or (scope = 'cookie' and subject = p_cookie)
      or (scope = 'ip' and subject = p_ip)
    );

  return jsonb_build_object('ok', true, 'reason', 'ok');
end;
$$;

revoke all on function public.study_usage_consume(date, text, text, text, timestamptz, integer, integer, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.study_usage_consume(date, text, text, text, timestamptz, integer, integer, integer, integer, integer) to service_role;
