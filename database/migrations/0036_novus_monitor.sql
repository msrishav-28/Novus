-- 0036: Novus AOI monitoring persistence (aois watchlist + bounded monitor snapshots + optional share monitoring metadata).
-- Strictly validated and bounded to keep Supabase Free tier (< 500 MB) safe against unbounded growth.
--
-- Security model:
--   * RLS is enabled on public.aois and public.monitor_snapshots with ZERO direct client policies intentionally.
--   * All direct table/sequence privileges are revoked from public, anon, and authenticated.
--   * Every read and write passes exclusively through bounded SECURITY DEFINER RPCs granted to anon.

alter table public.shares
  add column if not exists monitoring jsonb;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'shares_monitoring_size_chk'
      and conrelid = 'public.shares'::regclass
  ) then
    alter table public.shares
      add constraint shares_monitoring_size_chk
      check (monitoring is null or pg_column_size(monitoring) <= 16384);
  end if;
end
$$;

create table if not exists public.aois (
  id text primary key,
  label text not null check (char_length(label) between 1 and 120),
  lat numeric(6,2) not null check (lat between -90 and 90),
  lon numeric(6,2) not null check (lon between -180 and 180),
  radius_km int not null default 25 check (radius_km between 1 and 100),
  overall_score int not null default 0 check (overall_score between 0 and 100),
  overall_level text not null default 'LOW' check (overall_level in ('LOW', 'MODERATE', 'HIGH', 'EXTREME')),
  dominant_hazard text not null default 'Wildfire' check (char_length(dominant_hazard) between 1 and 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint aois_level_score_chk check (
    overall_level = case
      when overall_score >= 75 then 'EXTREME'
      when overall_score >= 50 then 'HIGH'
      when overall_score >= 25 then 'MODERATE'
      else 'LOW'
    end
  )
);

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'aois_level_score_chk'
      and conrelid = 'public.aois'::regclass
  ) then
    alter table public.aois
      add constraint aois_level_score_chk
      check (
        overall_level = case
          when overall_score >= 75 then 'EXTREME'
          when overall_score >= 50 then 'HIGH'
          when overall_score >= 25 then 'MODERATE'
          else 'LOW'
        end
      );
  end if;
end
$$;

create index if not exists aois_updated_idx on public.aois (updated_at desc);

-- Intentionally zero direct client RLS policies: all access goes through bounded SECURITY DEFINER RPCs.
alter table public.aois enable row level security;

create table if not exists public.monitor_snapshots (
  id bigserial primary key,
  aoi_id text not null references public.aois(id) on delete cascade,
  overall_score int not null check (overall_score between 0 and 100),
  overall_level text not null check (overall_level in ('LOW', 'MODERATE', 'HIGH', 'EXTREME')),
  dominant_hazard text not null check (char_length(dominant_hazard) between 1 and 40),
  temp_c numeric(5,1) check (temp_c is null or temp_c between -90 and 70),
  precip_30d_mm numeric(6,1) check (precip_30d_mm is null or precip_30d_mm between 0 and 10000),
  us_aqi int check (us_aqi is null or us_aqi between 0 and 1000),
  firms_count int not null default 0 check (firms_count between 0 and 100000),
  captured_at timestamptz not null default now(),
  constraint monitor_snapshots_level_score_chk check (
    overall_level = case
      when overall_score >= 75 then 'EXTREME'
      when overall_score >= 50 then 'HIGH'
      when overall_score >= 25 then 'MODERATE'
      else 'LOW'
    end
  )
);

create index if not exists monitor_snapshots_aoi_idx on public.monitor_snapshots (aoi_id, captured_at desc, id desc);

-- Intentionally zero direct client RLS policies: all access goes through bounded SECURITY DEFINER RPCs.
alter table public.monitor_snapshots enable row level security;

revoke all on table public.aois, public.monitor_snapshots from public, anon, authenticated;
revoke all on sequence public.monitor_snapshots_id_seq from public, anon, authenticated;

-- Pin or refresh an AOI on the public watchlist (bounded to 200 rows; overall_level strictly derived from overall_score).
create or replace function public.pin_aoi(
  p_label text,
  p_lat numeric,
  p_lon numeric,
  p_radius_km int default 25,
  p_overall_score int default 0,
  p_overall_level text default 'LOW',
  p_dominant_hazard text default 'Wildfire'
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_label text;
  v_lat numeric(6,2);
  v_lon numeric(6,2);
  v_radius int;
  v_score int;
  v_level text;
  v_dom text;
  v_id text;
begin
  v_label := overflight_private.clean_text(p_label, 120);
  if v_label is null then
    raise exception 'invalid label' using errcode = '22023';
  end if;
  if p_lat is null or p_lon is null or not (p_lat between -90 and 90) or not (p_lon between -180 and 180) then
    raise exception 'invalid coordinates' using errcode = '22023';
  end if;
  v_lat := round(p_lat, 2);
  v_lon := round(p_lon, 2);
  v_radius := greatest(1, least(100, coalesce(p_radius_km, 25)));
  v_score := greatest(0, least(100, coalesce(p_overall_score, 0)));
  -- Always derive overall_level deterministically from overall_score so mismatched pairs cannot be stored.
  v_level := case
    when v_score >= 75 then 'EXTREME'
    when v_score >= 50 then 'HIGH'
    when v_score >= 25 then 'MODERATE'
    else 'LOW'
  end;
  v_dom := coalesce(overflight_private.clean_text(p_dominant_hazard, 40), 'Wildfire');
  v_id := substr(md5(format('%s:%s:%s', v_lat, v_lon, v_radius)), 1, 10);

  -- Serialize AOI upserts + 200-row pruning so concurrent pins cannot overshoot the cap.
  perform pg_advisory_xact_lock(hashtext('novus_aois_prune'));

  insert into public.aois (id, label, lat, lon, radius_km, overall_score, overall_level, dominant_hazard, updated_at)
  values (v_id, v_label, v_lat, v_lon, v_radius, v_score, v_level, v_dom, now())
  on conflict (id) do update
    set label = excluded.label,
        overall_score = excluded.overall_score,
        overall_level = excluded.overall_level,
        dominant_hazard = excluded.dominant_hazard,
        updated_at = now();

  -- Keep at most 200 recent AOI rows so database stays well inside Free tier bounds.
  delete from public.aois
  where id in (
    select id from public.aois order by updated_at desc offset 200
  );

  return v_id;
end
$$;

create or replace function public.list_aois(p_limit int default 12)
returns table (
  id text,
  label text,
  lat numeric,
  lon numeric,
  radius_km int,
  overall_score int,
  overall_level text,
  dominant_hazard text,
  updated_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select id, label, lat, lon, radius_km, overall_score, overall_level, dominant_hazard, updated_at
  from public.aois
  order by updated_at desc
  limit greatest(1, least(30, coalesce(p_limit, 12)));
$$;

-- Record a time-series monitoring snapshot for a pinned AOI and prune that AOI cleanly to at most 48 latest rows.
create or replace function public.record_monitor_snapshot(
  p_aoi_id text,
  p_overall_score int default 0,
  p_dominant_hazard text default 'Wildfire',
  p_temp_c numeric default null,
  p_precip_30d_mm numeric default null,
  p_us_aqi int default null,
  p_firms_count int default 0
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_aoi_id text;
  v_score int;
  v_level text;
  v_dom text;
  v_temp numeric(5,1);
  v_precip numeric(6,1);
  v_aqi int;
  v_firms int;
  v_id bigint;
begin
  v_aoi_id := btrim(coalesce(p_aoi_id, ''));
  if char_length(v_aoi_id) not between 1 and 64 or not exists (select 1 from public.aois where id = v_aoi_id) then
    raise exception 'unknown aoi' using errcode = '22023';
  end if;

  if p_temp_c is not null and not (p_temp_c between -90 and 70) then
    raise exception 'invalid temp_c' using errcode = '22023';
  end if;
  if p_precip_30d_mm is not null and not (p_precip_30d_mm between 0 and 10000) then
    raise exception 'invalid precip_30d_mm' using errcode = '22023';
  end if;
  if p_us_aqi is not null and not (p_us_aqi between 0 and 1000) then
    raise exception 'invalid us_aqi' using errcode = '22023';
  end if;
  if p_firms_count is not null and not (p_firms_count between 0 and 100000) then
    raise exception 'invalid firms_count' using errcode = '22023';
  end if;

  v_score := greatest(0, least(100, coalesce(p_overall_score, 0)));
  v_level := case
    when v_score >= 75 then 'EXTREME'
    when v_score >= 50 then 'HIGH'
    when v_score >= 25 then 'MODERATE'
    else 'LOW'
  end;
  v_dom := coalesce(overflight_private.clean_text(p_dominant_hazard, 40), 'Wildfire');
  v_temp := case when p_temp_c is null then null else round(p_temp_c, 1) end;
  v_precip := case when p_precip_30d_mm is null then null else round(p_precip_30d_mm, 1) end;
  v_aqi := p_us_aqi;
  v_firms := coalesce(p_firms_count, 0);

  perform pg_advisory_xact_lock(hashtext('novus.snapshot:' || v_aoi_id));

  insert into public.monitor_snapshots (
    aoi_id, overall_score, overall_level, dominant_hazard,
    temp_c, precip_30d_mm, us_aqi, firms_count, captured_at
  )
  values (
    v_aoi_id, v_score, v_level, v_dom,
    v_temp, v_precip, v_aqi, v_firms, now()
  )
  returning id into v_id;

  -- Prune per-AOI history strictly to the 48 latest rows (<= 9,600 rows across 200 AOIs).
  delete from public.monitor_snapshots
  where aoi_id = v_aoi_id
    and id in (
      select id
      from public.monitor_snapshots
      where aoi_id = v_aoi_id
      order by captured_at desc, id desc
      offset 48
    );

  return v_id;
end
$$;

create or replace function public.list_monitor_snapshots(
  p_aoi_id text,
  p_limit int default 24
)
returns table (
  id bigint,
  aoi_id text,
  overall_score int,
  overall_level text,
  dominant_hazard text,
  temp_c numeric,
  precip_30d_mm numeric,
  us_aqi int,
  firms_count int,
  captured_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select
    id, aoi_id, overall_score, overall_level, dominant_hazard,
    temp_c, precip_30d_mm, us_aqi, firms_count, captured_at
  from public.monitor_snapshots
  where aoi_id = btrim(coalesce(p_aoi_id, ''))
  order by captured_at desc, id desc
  limit greatest(1, least(48, coalesce(p_limit, 24)));
$$;

revoke all on function public.pin_aoi(text, numeric, numeric, int, int, text, text) from public, anon, authenticated;
revoke all on function public.list_aois(int) from public, anon, authenticated;
revoke all on function public.record_monitor_snapshot(text, int, text, numeric, numeric, int, int) from public, anon, authenticated;
revoke all on function public.list_monitor_snapshots(text, int) from public, anon, authenticated;

grant execute on function public.pin_aoi(text, numeric, numeric, int, int, text, text) to anon;
grant execute on function public.list_aois(int) to anon;
grant execute on function public.record_monitor_snapshot(text, int, text, numeric, numeric, int, int) to anon;
grant execute on function public.list_monitor_snapshots(text, int) to anon;

notify pgrst, 'reload schema';
