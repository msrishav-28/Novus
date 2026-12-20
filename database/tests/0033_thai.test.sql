-- Checks for 0033_thai.sql. Run as begin; <0033>; <this file>; rollback.  Nothing survives.
-- Row writes only (a few test tabs, their events, the counter row log_events adds to), all rolled back. Quick on
-- purpose: the test tabs' log_events calls hold this minute's event_rate row until the rollback, and other tabs' calls
-- wait for it (CLAUDE.md), so this computes no stats and reads only the rows it wrote. Run it once, at a quiet time.

do $$
declare
  ev  jsonb := jsonb_build_array(jsonb_build_object('type', 'view', 'p', jsonb_build_object('entry', 'landing')));
  r   text;
  l   text;
  -- api/_lib/i18n/locales.ts LOCALES, letter for letter (api/e.test.ts holds the migration's own list to it)
  v_langs constant text[] := array['en', 'es', 'fr', 'de', 'pt-BR', 'it', 'nl', 'pl', 'tr', 'id', 'uk', 'ja', 'ko',
                                   'zh-Hans', 'zh-Hant', 'ar', 'ru', 'vi', 'hu', 'th'];
  v_def text;
begin
  foreach r in array array['anon', 'authenticated'] loop
    if has_function_privilege(r, 'overflight_private.admin_stats_compute(text)', 'execute') then
      raise exception 'grants: % can call a private stats function', r;
    end if;
    if not has_function_privilege(r, 'public.log_events(jsonb)', 'execute') then raise exception 'grants: % cannot call log_events', r; end if;
  end loop;

  -- ── Every language of the app is kept as the tab's language, Thai among them ──── ──────────
  foreach l in array v_langs loop
    perform public.log_events(jsonb_build_object('sid', format('test33_%s_aaaaaaaaaaaaaaa', replace(l, '-', '_')), 'ctx', jsonb_build_object('lang', l), 'events', ev));
    if (select lang from public.event_sessions where sid = format('test33_%s_aaaaaaaaaaaaaaa', replace(l, '-', '_'))) is distinct from l then
      raise exception 'locale % was not kept', l;
    end if;
  end loop;

  -- ── Persian is no longer one (nor Hindi): the tab is counted, its language is none; its browser's is kept ──
  perform public.log_events(jsonb_build_object('sid', 'test33_old_fa_aaaaaaaaaaaa', 'ctx', jsonb_build_object('lang', 'fa', 'browser_lang', 'fa'), 'events', ev));
  if (select (lang, browser_lang, n) from public.event_sessions where sid = 'test33_old_fa_aaaaaaaaaaaa') is distinct from (null::text, 'fa'::text, 1) then
    raise exception 'a Persian tab: %', (select (lang, browser_lang, n) from public.event_sessions where sid = 'test33_old_fa_aaaaaaaaaaaa');
  end if;
  -- …and a code that never was one, or a locale in another case, as before.
  foreach l in array array['TH', 'th-TH', 'hi', 'xx', ''] loop
    perform public.log_events(jsonb_build_object('sid', format('test33_bad_%s_aaaaaaaaaaaa', md5(l)::varchar(6)), 'ctx', jsonb_build_object('lang', l), 'events', ev));
    if (select lang from public.event_sessions where sid = format('test33_bad_%s_aaaaaaaaaaaa', md5(l)::varchar(6))) is not null then
      raise exception 'lang "%" was kept', l;
    end if;
  end loop;
  -- A Thai browser reading Thai: both kept.
  perform public.log_events(jsonb_build_object('sid', 'test33_th_browser_aaaaaaaa', 'ctx', jsonb_build_object('lang', 'th', 'browser_lang', 'th'), 'events', ev));
  if (select (lang, browser_lang) from public.event_sessions where sid = 'test33_th_browser_aaaaaaaa') is distinct from ('th'::text, 'th'::text) then
    raise exception 'a Thai tab lost its language or its browser''s';
  end if;

  -- ── log_events' own list is the app's, and nothing else of it changed ──────────────────────
  v_def := pg_get_functiondef('public.log_events(jsonb)'::regprocedure);
  if v_def !~ $re$'zh-Hans', 'zh-Hant', 'ar', 'ru', 'vi', 'hu', 'th'\]$re$ or v_def ~ $re$'hi'|'fa'$re$ then
    raise exception 'log_events does not list the app''s languages';
  end if;
  if v_def !~ 'v_room := 2000 - coalesce' or v_def !~ 'if v_recent >= 6000 then return; end if;' or v_def !~ $re$jmatch\(v_ctx, 'browser_lang'$re$ then
    raise exception 'log_events lost a limit or the browser language';
  end if;

  -- ── The stats function is 0032's, untouched: 30 languages, of which the rollups now hold 22 ──
  v_def := pg_get_functiondef('overflight_private.admin_stats_compute(text)'::regprocedure);
  if v_def !~ $re$when type = 'session' and dim = 'lang' then 30$re$ then
    raise exception 'admin_stats_compute does not list 30 languages';
  end if;

  raise notice '0033 checks passed';
end
$$;
