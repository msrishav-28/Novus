-- 0033: Thai in Persian's place among the app's languages (owner, 2026-12-01).
--
-- The app no longer speaks Persian and speaks Thai instead (api/_lib/i18n/locales.ts LOCALES: `fa` out, `th` in).
-- One function names the app's languages, and only it changes here: no table, no index, no rollup, no stats function.
--   * log_events' list of the app's locales takes `th` and drops `fa`, so a tab shown in Thai records its language
--     (0028 stores null for a code it does not know). A tab still showing Persian, from a page loaded before the app
--     was deployed, records none from then on, as any tab with an unknown code; its browser language (`browser_lang`,
--     any language) is kept as before, so Persian browsers stay visible on the admin page as a language the site does
--     not speak.
--   * admin_stats_compute is not touched: since 0032 it lists 30 values of session.lang, and the rollups now hold 22
--     (the 20 the app speaks, and the Hindi and Persian tabs of the days it spoke those: nothing is deleted). The
--     admin page names a retired code by its language (src/admin/format.ts RETIRED_LANGUAGES).
-- Nothing is backfilled. The client may deploy before or after this: before it, a Thai tab's `lang` is stored as none
-- (the tab is counted, its language is not), which this migration ends for the tabs that come after it.
--
-- No table is altered and no lock is held beyond the function's own catalog row, so this needs no quiet minute; its
-- test writes test tabs through log_events, all rolled back (see its header).
-- Needs 0032 (log_events as it stands) and 0028 (the browser language). Idempotent: create or replace of this
-- project's function.

-- ── log_events ──────────────────────────────────────────────────────────────────────────────
-- 0032's, with th in fa's place.

create or replace function public.log_events(batch jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sid    text;
  v_ctx    jsonb;
  v_events jsonb;
  v_n      int;
  v_ses    public.event_sessions;
  v_known  boolean;
  v_room   int;
  v_ref    text;
  ev       jsonb;
  v_type   text[] := '{}';
  v_props  jsonb[] := '{}';
  v_dts    bigint[] := '{}';
  v_p      jsonb;
  v_take   int;
  i        int;
  v_minute timestamptz := date_trunc('minute', now());
  v_recent numeric;
  v_searches int := 0;
  v_shares int := 0;
  v_tabs   int := 0;
  v_active int := 0;
  v_lapses int := 0;
  -- The app's languages (0027; 0028 adds ru, vi, fa and hi; 0032 puts hu in hi's place; 0033 th in fa's), exactly
  -- api/_lib/i18n/locales.ts LOCALES.
  v_langs  constant text[] := array['en', 'es', 'fr', 'de', 'pt-BR', 'it', 'nl', 'pl', 'tr', 'id', 'uk', 'ja', 'ko',
                                    'zh-Hans', 'zh-Hant', 'ar', 'ru', 'vi', 'hu', 'th'];
  v_lang   text;
  v_blang  text;
begin
  if batch is null or jsonb_typeof(batch) is distinct from 'object' or octet_length(batch::text) > 16384 then
    raise exception 'invalid batch' using errcode = '22023';
  end if;
  v_sid := batch ->> 'sid';
  if jsonb_typeof(batch -> 'sid') is distinct from 'string' or v_sid !~ '^[A-Za-z0-9_-]{16,32}$' then
    raise exception 'invalid session' using errcode = '22023';
  end if;
  v_events := batch -> 'events';
  if jsonb_typeof(v_events) is distinct from 'array' then raise exception 'invalid events' using errcode = '22023'; end if;
  v_n := jsonb_array_length(v_events);
  if v_n = 0 then return; end if;
  if v_n > 50 then raise exception 'too many events' using errcode = '22023'; end if;

  -- Limits, before any per-event work (0020: constant cost, whatever the traffic): 2000 events per tab overall; 120 a
  -- minute per tab, on average since its first batch (and 120 in its first minute); 6000 events + new tabs a minute
  -- overall, over a sliding minute of the event_rate counters.
  select * into v_ses from public.event_sessions where sid = v_sid;
  v_known := found;
  if v_known and v_ses.n >= 2000 then return; end if;
  v_room := 2000 - coalesce(v_ses.n, 0);
  if v_known then
    v_room := least(v_room, (120 * (1 + floor(extract(epoch from now() - v_ses.first_at) / 60)))::int - v_ses.n);
  end if;
  if v_room <= 0 then return; end if;
  select coalesce(sum(r.n) filter (where r.minute = v_minute), 0)
         + coalesce(sum(r.n) filter (where r.minute = v_minute - interval '1 minute'), 0)
           * (1 - extract(epoch from now() - v_minute) / 60)
    into v_recent
  from overflight_private.event_rate r where r.minute >= v_minute - interval '1 minute';
  if v_recent >= 6000 then return; end if;

  v_ctx := case when jsonb_typeof(batch -> 'ctx') = 'object' then batch -> 'ctx' else '{}'::jsonb end;
  -- The language the app was showing when the batch was sent (0027): one of its locales, else none.
  v_lang := overflight_private.jenum(v_ctx, 'lang', v_langs);
  -- The browser's first language (0028): its primary subtag, any language, else none.
  v_blang := overflight_private.jmatch(v_ctx, 'browser_lang', '^[a-z]{2,3}$', 3);
  for ev in select value from jsonb_array_elements(v_events) loop
    exit when cardinality(v_type) >= v_room;
    continue when jsonb_typeof(ev) is distinct from 'object' or jsonb_typeof(ev -> 'type') is distinct from 'string';
    v_p := overflight_private.event_props(ev ->> 'type', ev -> 'p');
    continue when v_p is null;
    v_type := array_append(v_type, ev ->> 'type');
    if ev ->> 'type' = 'search' then v_searches := v_searches + 1;
    elsif ev ->> 'type' = 'share_action' then v_shares := v_shares + 1;
    elsif ev ->> 'type' = 'timelapse_open' then v_lapses := v_lapses + 1; end if;
    v_props := array_append(v_props, v_p);
    v_dts := array_append(v_dts, coalesce(overflight_private.jint(ev, 'dt', 0, 600000), 0));
  end loop;
  v_take := cardinality(v_type);
  if v_take = 0 then return; end if; -- nothing acceptable: no tab row either

  if not v_known then
    v_ref := lower(v_ctx ->> 'ref');
    if jsonb_typeof(v_ctx -> 'ref') is distinct from 'string' or char_length(v_ref) > 100 or v_ref !~ '^([a-z0-9-]+\.)+[a-z]{2,}$' then
      v_ref := null;
    end if;
    insert into public.event_sessions (sid, device, country, ref_host, utm, app_version, lang, browser_lang)
    values (
      v_sid,
      overflight_private.jenum(v_ctx, 'device', array['phone', 'tablet', 'desktop']),
      overflight_private.jmatch(v_ctx, 'country', '^[a-z]{2}$', 2),
      v_ref,
      nullif(concat_ws(' / ',
        overflight_private.clean_masked(v_ctx ->> 'utm_source', 40),
        overflight_private.clean_masked(v_ctx ->> 'utm_medium', 40),
        overflight_private.clean_masked(v_ctx ->> 'utm_campaign', 60)), ''),
      overflight_private.jmatch(v_ctx, 'v', '^([0-9a-f]{7}|\d{1,4}\.\d{1,4}\.\d{1,4}|dev)$', 24),
      v_lang,
      v_blang)
    on conflict (sid) do nothing;
    get diagnostics v_tabs = row_count;  -- 0 when another batch of this tab made the row first
    v_active := v_tabs;
  else
    if (v_ses.last_at at time zone overflight_private.admin_tz())::date < (now() at time zone overflight_private.admin_tz())::date then
      v_tabs := 1;  -- a tab counts once a day (0019): its first batch of this Eastern day
    end if;
    if v_ses.last_at < date_trunc('hour', now()) then
      v_active := 1;  -- and once an hour in the hourly chart (event_hours.active): its first batch of this hour
    end if;
  end if;

  for i in 1 .. v_take loop
    insert into public.events (created_at, sid, type, props)
    values (now() - make_interval(secs => v_dts[i] / 1000.0), v_sid, v_type[i], v_props[i]);
  end loop;

  -- A batch that names a language replaces the tab's (a switch in the language menu); one that names none keeps it.
  -- The browser's language stays as the tab's first batch to name one gave it (a row from before 0028 takes its next).
  update public.event_sessions set last_at = now(), n = n + v_take, lang = coalesce(v_lang, lang),
    browser_lang = coalesce(browser_lang, v_blang) where sid = v_sid;

  -- Count them (and a new tab) for the overall limit. 16 rows a minute, by tab, so concurrent batches rarely wait on
  -- the same row. The same row counts the batch's searches, shares and tabs for admin_live (0023), the tabs active
  -- this hour (0025) and the time-lapse opens (0026). A row an earlier log_events made has nulls there, and stays
  -- null: that minute was not counted in full.
  insert into overflight_private.event_rate as r (minute, shard, n, searches, shares, tabs, active, timelapses)
  values (v_minute, hashtext(v_sid) & 15, v_take + case when v_known then 0 else 1 end, v_searches, v_shares, v_tabs, v_active,
          v_lapses)
  on conflict (minute, shard) do update set n = r.n + excluded.n, searches = r.searches + excluded.searches,
    shares = r.shares + excluded.shares, tabs = r.tabs + excluded.tabs, active = r.active + excluded.active,
    timelapses = r.timelapses + excluded.timelapses;
end
$$;
