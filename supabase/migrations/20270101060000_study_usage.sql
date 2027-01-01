-- Daily counters for the public study page and guest dashboard demo.
-- Service role only. Anonymous and signed-in clients cannot read or write these rows.
-- Safe to run more than once.

create table if not exists public.study_usage (
  day date not null,
  scope text not null check (scope in ('site', 'cookie', 'ip')),
  subject text not null,
  plans integer not null default 0 check (plans >= 0),
  narrations integer not null default 0 check (narrations >= 0),
  chats integer not null default 0 check (chats >= 0),
  tts_replies integer not null default 0 check (tts_replies >= 0),
  realtime_sessions integer not null default 0 check (realtime_sessions >= 0),
  last_request_at timestamptz,
  realtime_started_at timestamptz,
  primary key (day, scope, subject)
);

alter table public.study_usage add column if not exists chats integer not null default 0;
alter table public.study_usage add column if not exists tts_replies integer not null default 0;
alter table public.study_usage add column if not exists realtime_sessions integer not null default 0;
alter table public.study_usage add column if not exists realtime_started_at timestamptz;

alter table public.study_usage enable row level security;

revoke all on public.study_usage from public, anon, authenticated;
grant all on public.study_usage to service_role;

drop function if exists public.study_usage_consume(date, text, text, text, timestamptz, integer, integer, integer, integer, integer);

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
  p_site_narration_limit integer,
  p_visitor_chat_limit integer default 3,
  p_visitor_tts_limit integer default 6,
  p_visitor_realtime_limit integer default 1,
  p_site_chat_limit integer default 60,
  p_site_tts_limit integer default 150,
  p_site_realtime_limit integer default 10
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
  if p_kind not in ('plan', 'narration', 'chat', 'tts', 'realtime') then
    return jsonb_build_object('ok', false, 'reason', 'unavailable');
  end if;
  if p_cookie is null or length(p_cookie) < 8 or p_ip is null or length(p_ip) < 8 then
    return jsonb_build_object('ok', false, 'reason', 'unavailable');
  end if;

  visitor_limit := case
    when p_kind = 'plan' then p_visitor_plan_limit
    when p_kind = 'narration' then p_visitor_narration_limit
    when p_kind = 'chat' then p_visitor_chat_limit
    when p_kind = 'tts' then p_visitor_tts_limit
    else p_visitor_realtime_limit
  end;
  site_limit := case
    when p_kind = 'plan' then p_site_plan_limit
    when p_kind = 'narration' then p_site_narration_limit
    when p_kind = 'chat' then p_site_chat_limit
    when p_kind = 'tts' then p_site_tts_limit
    else p_site_realtime_limit
  end;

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

  site_count := case
    when p_kind = 'plan' then site_row.plans
    when p_kind = 'narration' then site_row.narrations
    when p_kind = 'chat' then site_row.chats
    when p_kind = 'tts' then site_row.tts_replies
    else site_row.realtime_sessions
  end;
  cookie_count := case
    when p_kind = 'plan' then cookie_row.plans
    when p_kind = 'narration' then cookie_row.narrations
    when p_kind = 'chat' then cookie_row.chats
    when p_kind = 'tts' then cookie_row.tts_replies
    else cookie_row.realtime_sessions
  end;
  ip_count := case
    when p_kind = 'plan' then ip_row.plans
    when p_kind = 'narration' then ip_row.narrations
    when p_kind = 'chat' then ip_row.chats
    when p_kind = 'tts' then ip_row.tts_replies
    else ip_row.realtime_sessions
  end;

  if site_count >= site_limit or cookie_count >= visitor_limit or ip_count >= visitor_limit then
    return jsonb_build_object('ok', false, 'reason', 'limit');
  end if;

  update public.study_usage
    set plans = plans + case when p_kind = 'plan' then 1 else 0 end,
        narrations = narrations + case when p_kind = 'narration' then 1 else 0 end,
        chats = chats + case when p_kind = 'chat' then 1 else 0 end,
        tts_replies = tts_replies + case when p_kind = 'tts' then 1 else 0 end,
        realtime_sessions = realtime_sessions + case when p_kind = 'realtime' then 1 else 0 end,
        last_request_at = p_now,
        realtime_started_at = case when p_kind = 'realtime' then p_now else realtime_started_at end
    where day = p_day and (
      (scope = 'site' and subject = 'site')
      or (scope = 'cookie' and subject = p_cookie)
      or (scope = 'ip' and subject = p_ip)
    );

  return jsonb_build_object('ok', true, 'reason', 'ok');
end;
$$;

revoke all on function public.study_usage_consume(date, text, text, text, timestamptz, integer, integer, integer, integer, integer, integer, integer, integer, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.study_usage_consume(date, text, text, text, timestamptz, integer, integer, integer, integer, integer, integer, integer, integer, integer, integer, integer) to service_role;
