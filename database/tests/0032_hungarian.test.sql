-- Checks for 0032_hungarian.sql. Run as begin; <0032>; <this file>; rollback.  Nothing survives.
-- Row writes only (a few test tabs, their events, the counter row log_events adds to), all rolled back. Quick on
-- purpose: the test tabs' log_events calls hold this minute's event_rate row until the rollback, and other tabs' calls
-- wait for it (CLAUDE.md), so this computes no stats (admin_stats_compute's one change is checked in its text) and
-- reads only the rows it wrote. Run it once, at a quiet time.

do $$
declare
  ev  jsonb := jsonb_build_array(jsonb_build_object('type', 'view', 'p', jsonb_build_object('entry', 'landing')));
  r   text;
  l   text;
  -- api/_lib/i18n/locales.ts LOCALES, letter for letter (api/e.test.ts holds the migration's own list to it)
  v_langs constant text[] := array['en', 'es', 'fr', 'de', 'pt-BR', 'it', 'nl', 'pl', 'tr', 'id', 'uk', 'ja', 'ko',
                                   'zh-Hans', 'zh-Hant', 'ar', 'ru', 'vi', 'fa', 'hu'];
  v_def text;
begin
  foreach r in array array['anon', 'authenticated'] loop
    if has_function_privilege(r, 'overflight_private.admin_stats_compute(text)', 'execute') then
      raise exception 'grants: % can call a private stats function', r;
    end if;
    if not has_function_privilege(r, 'public.log_events(jsonb)', 'execute') then raise exception 'grants: % cannot call log_events', r; end if;
  end loop;

  -- ── Every language of the app is kept as the tab's language, Hungarian among them ──────────
  foreach l in array v_langs loop
    perform public.log_events(jsonb_build_object('sid', format('test32_%s_aaaaaaaaaaaaaaa', replace(l, '-', '_')), 'ctx', jsonb_build_object('lang', l), 'events', ev));
    if (select lang from public.event_sessions where sid = format('test32_%s_aaaaaaaaaaaaaaa', replace(l, '-', '_'))) is distinct from l then
      raise exception 'locale % was not kept', l;
    end if;
  end loop;

  -- ── Hindi is no longer one: the tab is counted, its language is none; its browser's language is kept ──
  perform public.log_events(jsonb_build_object('sid', 'test32_old_hi_aaaaaaaaaaaa', 'ctx', jsonb_build_object('lang', 'hi', 'browser_lang', 'hi'), 'events', ev));
  if (select (lang, browser_lang, n) from public.event_sessions where sid = 'test32_old_hi_aaaaaaaaaaaa') is distinct from (null::text, 'hi'::text, 1) then
    raise exception 'a Hindi tab: %', (select (lang, browser_lang, n) from public.event_sessions where sid = 'test32_old_hi_aaaaaaaaaaaa');
  end if;
  -- …and a code that never was one, or a locale in another case, as before.
  foreach l in array array['HU', 'hu-HU', 'xx', ''] loop
    perform public.log_events(jsonb_build_object('sid', format('test32_bad_%s_aaaaaaaaaaaa', md5(l)::varchar(6)), 'ctx', jsonb_build_object('lang', l), 'events', ev));
    if (select lang from public.event_sessions where sid = format('test32_bad_%s_aaaaaaaaaaaa', md5(l)::varchar(6))) is not null then
      raise exception 'lang "%" was kept', l;
    end if;
  end loop;
  -- A Hungarian browser reading Hungarian: both kept.
  perform public.log_events(jsonb_build_object('sid', 'test32_hu_browser_aaaaaaaa', 'ctx', jsonb_build_object('lang', 'hu', 'browser_lang', 'hu'), 'events', ev));
  if (select (lang, browser_lang) from public.event_sessions where sid = 'test32_hu_browser_aaaaaaaa') is distinct from ('hu'::text, 'hu'::text) then
    raise exception 'a Hungarian tab lost its language or its browser''s';
  end if;

  -- ── log_events' own list is the app's, and nothing else of it changed ──────────────────────
  v_def := pg_get_functiondef('public.log_events(jsonb)'::regprocedure);
  if v_def !~ $re$'zh-Hans', 'zh-Hant', 'ar', 'ru', 'vi', 'fa', 'hu'\]$re$ or v_def ~ $re$'hi'$re$ then
    raise exception 'log_events does not list the app''s languages';
  end if;
  if v_def !~ 'v_room := 2000 - coalesce' or v_def !~ 'if v_recent >= 6000 then return; end if;' or v_def !~ $re$jmatch\(v_ctx, 'browser_lang'$re$ then
    raise exception 'log_events lost a limit or the browser language';
  end if;

  -- ── The stats list 30 languages (the app's 20 and the ones it used to speak), every other list as before ──
  v_def := pg_get_functiondef('overflight_private.admin_stats_compute(text)'::regprocedure);
  if v_def !~ $re$when dim = 'cell' then 3000 when type = 'session' and dim = 'lang' then 30\s+when type = 'session' and dim in \('browser_lang', 'browser_lang_searched'\) then 200\s+else 15 end$re$ then
    raise exception 'admin_stats_compute does not list 30 languages and 200 browser languages';
  end if;
  if v_def !~ 'search_leg_keys' then raise exception 'admin_stats_compute lost 0031''s search legs'; end if;

  raise notice '0032 checks passed';
end
$$;
