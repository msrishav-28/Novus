import { Fragment, useEffect, useId, useRef, useState } from 'react'
import {
  assessImpact,
  buildDeterministicInsight,
  buildEvidenceBundle,
  fetchAiBrief,
  HAZARD_LIMITATIONS,
} from '@/monitoring'
import {
  listAois,
  listMonitorSnapshots,
  pinAoiWatchlist,
  recordMonitorSnapshot,
  type MonitorSnapshot,
  type WatchlistAoi,
} from '@/lib/backend'
import type { Place } from '@/types'
import { fetchHealthStatus, type HealthStatus } from '@/lib/health'
import { fetchGeeTileOverlay, type GeeLayer, type GeeTileOverlay } from '@/monitoring'
import type {
  EvidenceItem,
  HazardAssessment,
  ImpactAssessment,
  MonitoringInsight,
  MonitoringReport,
  RiskLevel,
  TrustTier,
} from '@shared/monitoring/types'
import { Glyph, cx } from '@/ui/system'
import s from './MonitoringPanel.module.css'

const RADII = [10, 25, 50] as const
const GEE_LAYERS: GeeLayer[] = ['temperature', 'fire', 'vegetation', 'warming', 'ozone']

export interface ObservabilityStatusMeta {
  label: string
  bannerTitle?: string
  tone: 'neutral' | 'sar' | 'warn'
}

export type InsightSegment =
  | { kind: 'text'; text: string }
  | { kind: 'cite'; id: string; raw: string }

export type WatchlistFilter = 'all' | 'alerts'

export function elevatedWatchlistItems(items: readonly WatchlistAoi[]): WatchlistAoi[] {
  return items.filter((item) => item.overallLevel === 'HIGH' || item.overallLevel === 'EXTREME')
}

export function WatchlistFilterControls({
  filter,
  alertCount,
  onChange,
}: {
  filter: WatchlistFilter
  alertCount: number
  onChange: (filter: WatchlistFilter) => void
}) {
  return (
    <div className={s.watchFilters} role="group" aria-label="Watchlist filter">
      <button type="button" className={cx(s.segBtn, filter === 'all' && s.segActive)} aria-pressed={filter === 'all'} onClick={() => onChange('all')}>All</button>
      <button type="button" className={cx(s.segBtn, filter === 'alerts' && s.segActive)} aria-pressed={filter === 'alerts'} onClick={() => onChange('alerts')}>Alerts ({alertCount})</button>
    </div>
  )
}

function toneClass(level: RiskLevel): string | undefined {
  if (level === 'EXTREME') return s.extreme
  if (level === 'HIGH') return s.elevated
  return undefined
}

function trustToneClass(tier: TrustTier): string | undefined {
  if (tier === 'Limited') return s.warnText
  if (tier === 'Moderate') return s.iceText
  return undefined
}

/**
 * Parses Open-Meteo / GloFAS / ISO timestamps (treating naive YYYY-MM-DDTHH:MM as UTC per timezone=GMT)
 * and formats a terse Swiss UTC label plus relative age.
 */
export function formatObservedUtcAndAge(observedAt?: string, nowMs = Date.now()): string {
  if (!observedAt || !observedAt.trim()) return '— · unavailable'
  const clean = observedAt.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()
  if (!clean) return '— · unavailable'
  let iso = clean
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    iso = `${clean}T00:00:00Z`
  } else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(clean)) {
    iso = `${clean}Z`
  }
  const ms = Date.parse(iso)
  if (!Number.isFinite(ms)) return clean.length > 32 ? clean.slice(0, 32) : clean

  const d = new Date(ms)
  const utcStamp = `${d.toISOString().slice(0, 16).replace('T', ' ')} UTC`
  const diffMin = Math.round((nowMs - ms) / 60_000)
  if (diffMin < 0) return `${utcStamp} (forecast)`
  if (diffMin < 2) return `${utcStamp} (just now)`
  if (diffMin < 60) return `${utcStamp} (${diffMin}m ago)`
  const diffHr = Math.round(diffMin / 60)
  if (diffHr < 48) return `${utcStamp} (${diffHr}h ago)`
  const diffDays = Math.round(diffHr / 24)
  return `${utcStamp} (${diffDays}d ago)`
}

/**
 * Honest observability classifier for UI badges & banners.
 * Never claims "Clear optical" when zero optical scenes exist.
 */
export function observabilityStatusMeta(report: MonitoringReport): ObservabilityStatusMeta {
  const { status, cloudCoverAvgPct, opticalAbstained } = report.observability
  const { opticalScenes, radarScenes } = report.coverage
  const pct = cloudCoverAvgPct !== undefined ? ` (${Math.round(cloudCoverAvgPct)}%)` : ''

  if (status === 'cloud-blind') {
    return {
      label: `Cloud-blind${pct} · abstained`,
      bannerTitle: 'Cloud-blind · Optical Abstained (>40% cloud)',
      tone: 'warn',
    }
  }
  if (status === 'sar-fallback') {
    return {
      label: `Sentinel-1 SAR Priority${pct}`,
      bannerTitle: 'Sentinel-1 SAR Priority · Optical Abstained (>40% cloud)',
      tone: 'sar',
    }
  }
  if (status === 'sar-only') {
    return {
      label: `Sentinel-1 SAR Priority · ${radarScenes} SAR`,
      bannerTitle: 'Sentinel-1 SAR Priority · 0 optical scenes',
      tone: 'sar',
    }
  }
  if (status === 'no-optical' || opticalScenes === 0) {
    if (radarScenes > 0) {
      return {
        label: `Sentinel-1 SAR Priority · ${radarScenes} SAR`,
        bannerTitle: 'Sentinel-1 SAR Priority · 0 optical scenes',
        tone: 'sar',
      }
    }
    return {
      label: 'No optical scenes · abstained',
      bannerTitle: 'No optical or SAR imagery · Optical Abstained',
      tone: 'warn',
    }
  }
  if (status === 'partial-cloud') {
    return {
      label: `Partial cloud${pct}`,
      bannerTitle: opticalAbstained ? 'Partial cloud · Optical Abstained' : undefined,
      tone: opticalAbstained ? 'warn' : 'neutral',
    }
  }
  return { label: `Clear optical${pct}`, tone: 'neutral' }
}

/** Splits an insight brief into text spans and `[E1..En]` citation tokens. */
export function parseInsightSegments(summary: string): InsightSegment[] {
  const segments: InsightSegment[] = []
  const re = /\[(E\d+)\]/g
  let last = 0
  for (const m of summary.matchAll(re)) {
    const idx = m.index ?? 0
    if (idx > last) {
      segments.push({ kind: 'text', text: summary.slice(last, idx) })
    }
    segments.push({ kind: 'cite', id: m[1], raw: m[0] })
    last = idx + m[0].length
  }
  if (last < summary.length) {
    segments.push({ kind: 'text', text: summary.slice(last) })
  }
  return segments
}

function pressureDisplay(report: MonitoringReport): string {
  const w = report.weather
  if (!w) return '—'
  const p = w.pressureMslHpa ?? w.surfacePressureHpa
  if (p === undefined) return '—'
  return `${Math.round(p)} hPa${w.pressureMslHpa !== undefined ? ' MSL' : ''}`
}

function escapeMdCell(v: string): string {
  return v.replace(/[\r\n]+/g, ' ').replace(/\|/g, '\\|').trim()
}

/** Builds a clean Markdown situational brief suitable for operator handoff & download. */
export function formatMonitoringMarkdown(
  place: Place,
  report: MonitoringReport,
  impact: ImpactAssessment,
  bundle: readonly EvidenceItem[],
  insight: MonitoringInsight,
): string {
  const obs = observabilityStatusMeta(report)
  const observedStamp = formatObservedUtcAndAge(report.weather?.observedAt ?? report.air?.observedAt ?? report.flood?.observedAt)
  const w = report.weather
  const lines: string[] = [
    `# Novus Environmental Brief — ${place.label}`,
    '',
    `- **Coordinates:** ${place.lat.toFixed(4)}, ${place.lon.toFixed(4)}`,
    `- **AOI Radius / Area:** ${impact.radiusKm} km (${impact.aoiAreaKm2} km2)`,
    `- **Overall Risk:** ${report.overallScore}/100 (${report.overallLevel}) · Dominant: ${report.dominantHazard.label}`,
    `- **Trust Tier & Feed Quality:** ${report.trustTier} (${report.dataQuality})`,
    `- **Latest Telemetry Observed:** ${observedStamp}`,
    `- **Observability:** ${obs.bannerTitle ?? obs.label} (${report.coverage.opticalScenes} optical / ${report.coverage.clearOpticalScenes} clear / ${report.coverage.radarScenes} SAR)`,
    '',
    '## Executive Summary',
    '',
    `${insight.summary}`,
    '',
    `_Source: ${insight.source} · Verified citations: ${insight.verified ? 'yes' : 'no'} · Optical abstained: ${insight.abstainedOptical ? 'yes' : 'no'}_`,
    '',
    '## Multi-Hazard Assessment',
    '',
    '| Hazard | Score | Level | Confidence | Primary Driver | Scientific Limitation |',
    '| --- | --- | --- | --- | --- | --- |',
    ...report.hazards.map((h) => {
      const lim = h.limitations || HAZARD_LIMITATIONS[h.id]
      return `| ${escapeMdCell(h.label)} | ${h.score}/100 | ${escapeMdCell(h.level)} | ${Math.round(h.confidence * 100)}% | ${escapeMdCell(h.driver)} | ${escapeMdCell(lim)} |`
    }),
    '',
    '## Surface, Hydrologic & Impact Telemetry',
    '',
    `- **Air Temperature:** ${w ? `${w.tempC.toFixed(1)} °C` : '—'}`,
    `- **Heat Index:** ${w?.heatIndexC !== undefined ? `${w.heatIndexC.toFixed(1)} °C` : '—'}`,
    `- **Relative Humidity:** ${w?.humidityPct !== undefined ? `${Math.round(w.humidityPct)}%` : '—'}`,
    `- **Wind Speed (10 m):** ${w?.windSpeedKmh !== undefined ? `${Math.round(w.windSpeedKmh)} km/h` : '—'}`,
    `- **Pressure:** ${pressureDisplay(report)}`,
    `- **Observed Rainfall (7d / 30d):** ${w?.precip7dMm !== undefined ? `${w.precip7dMm.toFixed(0)} mm` : '—'} / ${w?.precip30dMm !== undefined ? `${w.precip30dMm.toFixed(0)} mm` : '—'}`,
    `- **Soil Moisture (0–7 cm):** ${w?.soilMoisture !== undefined ? `${Math.round(w.soilMoisture * 100)}%` : '—'}`,
    `- **GloFAS River Discharge (current / 3d peak):** ${
      report.flood
        ? `${report.flood.riverDischargeM3s.toFixed(1)} m3/s / ${report.flood.riverDischargeMax3dM3s.toFixed(1)} m3/s${
            report.flood.dischargeAnomalyRatio !== undefined ? ` (${report.flood.dischargeAnomalyRatio.toFixed(2)}x seasonal median)` : ''
          }`
        : '—'
    }`,
    `- **US AQI:** ${report.air?.usAqi !== undefined ? `${Math.round(report.air.usAqi)} (${report.air.category})` : '—'}`,
    `- **NASA FIRMS VIIRS NOAA-20/21 Hotspots:** ${report.firmsCount !== undefined ? report.firmsCount : '—'}`,
    `- **Exposure Estimate:** ${impact.elevatedAreaHa} ha elevated footprint · ${impact.estimatedCo2eTonnes} tCO2e · Crop stress: ${impact.cropStressLevel} · Runoff pressure: ${impact.waterRunoffPressure}`,
    `- **Impact Limitation:** ${impact.limitations}`,
    '',
    '## Evidence Ledger',
    '',
    ...bundle.map((e) => `- **[${e.id}] ${e.source} — ${e.metric}:** ${e.value}${e.observedAt ? ` (Observed: ${e.observedAt})` : ''}`),
    '',
    '---',
    'Data sources: Copernicus Sentinel data, Open-Meteo & Copernicus GloFAS, NASA FIRMS VIIRS NOAA-20/21.',
  ]
  return lines.join('\n')
}

function slugifyPlace(label: string): string {
  return (
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'aoi'
  )
}

function limitationFor(h: HazardAssessment): string {
  return h.limitations || HAZARD_LIMITATIONS[h.id]
}

export interface MonitoringPanelProps {
  monitoring: MonitoringReport
  place: Place
  onSelectPlace?: (place: Place) => void
  onShare?: () => void
  initialViewMode?: 'cards' | 'table'
  initialCiteId?: string | null
}

export function MonitoringPanel({
  monitoring,
  place,
  onSelectPlace,
  onShare,
  initialViewMode = 'cards',
  initialCiteId = null,
}: MonitoringPanelProps) {
  const { overallScore, overallLevel, trustTier, dominantHazard, hazards, weather, air, flood, firmsCount, dataQuality, coverage, observability } =
    monitoring
  const [radiusKm, setRadiusKm] = useState<number>(monitoring.impact?.radiusKm ?? 25)
  const [viewMode, setViewMode] = useState<'cards' | 'table'>(initialViewMode)
  const [pinned, setPinned] = useState(false)
  const [insight, setInsight] = useState<MonitoringInsight | null>(null)
  const [selectedCiteId, setSelectedCiteId] = useState<string | null>(initialCiteId)
  const [watchlistOpen, setWatchlistOpen] = useState(false)
  const [watchlistItems, setWatchlistItems] = useState<WatchlistAoi[]>([])
  const [watchlistFilter, setWatchlistFilter] = useState<WatchlistFilter>('all')
  const [watchlistLoading, setWatchlistLoading] = useState(false)
  const [snapshotsByAoi, setSnapshotsByAoi] = useState<Record<string, MonitorSnapshot[]>>({})
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const [health, setHealth] = useState<HealthStatus | null>(null)
  const [geeLayer, setGeeLayer] = useState<GeeLayer>('temperature')
  const [geeOverlay, setGeeOverlay] = useState<GeeTileOverlay | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void fetchHealthStatus(controller.signal).then((status) => { if (!controller.signal.aborted) setHealth(status) })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setGeeOverlay(null)
    void fetchGeeTileOverlay(geeLayer, controller.signal).then((overlay) => { if (!controller.signal.aborted) setGeeOverlay(overlay) })
    return () => controller.abort()
  }, [geeLayer])

  const watchlistDrawerId = useId()
  const evidenceInspectorId = useId()
  const watchlistBtnRef = useRef<HTMLButtonElement | null>(null)
  const lastCiteTriggerRef = useRef<HTMLButtonElement | null>(null)

  const impact = assessImpact(monitoring, radiusKm)
  const reportWithImpact: MonitoringReport = { ...monitoring, impact }
  const radiusChanged = monitoring.impact !== undefined && monitoring.impact.radiusKm !== radiusKm
  const bundle =
    !radiusChanged && monitoring.evidenceBundle?.length
      ? monitoring.evidenceBundle
      : buildEvidenceBundle(reportWithImpact, place.label, place.lat, place.lon)
  const activeInsight = insight ?? buildDeterministicInsight(place.label, reportWithImpact, bundle)
  const obs = observabilityStatusMeta(monitoring)
  const observedLabel = formatObservedUtcAndAge(weather?.observedAt ?? air?.observedAt ?? flood?.observedAt)
  const segments = parseInsightSegments(activeInsight.summary)
  const selectedEvidence = selectedCiteId ? bundle.find((e) => e.id === selectedCiteId) : undefined
  const elevatedItems = elevatedWatchlistItems(watchlistItems)
  const visibleWatchlistItems = watchlistFilter === 'alerts' ? elevatedItems : watchlistItems

  useEffect(() => {
    setPinned(false)
    setInsight(null)
    setSelectedCiteId(null)
    const ctrl = new AbortController()
    void fetchAiBrief(place.label, place.lat, place.lon, { ...reportWithImpact, evidenceBundle: bundle }, ctrl.signal).then((res) => {
      if (!ctrl.signal.aborted) setInsight(res)
    })
    return () => ctrl.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place.lat, place.lon, overallScore, radiusKm])

  async function refreshWatchlist(announce = false) {
    setWatchlistLoading(true)
    const items = await listAois(12)
    setWatchlistItems(items)
    setWatchlistLoading(false)
    if (announce) {
      setAnnouncement(items.length ? `Loaded ${items.length} pinned Watchlist site${items.length === 1 ? '' : 's'}.` : 'Watchlist has no pinned AOIs.')
    }
  }

  async function onPin() {
    const updated = await pinAoiWatchlist({
      label: place.label,
      lat: place.lat,
      lon: place.lon,
      radiusKm,
      overallScore,
      overallLevel,
      dominantHazard: dominantHazard.label,
    })
    setPinned(true)
    setWatchlistItems(updated)
    const pinnedItem = updated[0]
    if (pinnedItem?.id) {
      await recordMonitorSnapshot({
        aoiId: pinnedItem.id,
        overallScore,
        dominantHazard: dominantHazard.label,
        tempC: weather?.tempC,
        precip30dMm: weather?.precip30dMm,
        usAqi: air?.usAqi,
        firmsCount,
      })
      setSnapshotsByAoi((prev) => {
        if (!prev[pinnedItem.id]) return prev
        const next = { ...prev }
        delete next[pinnedItem.id]
        return next
      })
    }
    setAnnouncement(`Pinned ${place.label} (${radiusKm} km AOI) to Watchlist.`)
  }

  function onToggleCitation(id: string) {
    const item = bundle.find((e) => e.id === id)
    if (selectedCiteId === id) {
      setSelectedCiteId(null)
      setAnnouncement(`Closed evidence ${id}.`)
    } else {
      setSelectedCiteId(id)
      setAnnouncement(item ? `Inspecting ${id}: ${item.source}, ${item.metric}.` : `Evidence ${id} not indexed.`)
    }
  }

  function onToggleWatchlist() {
    const next = !watchlistOpen
    setWatchlistOpen(next)
    if (next) {
      void refreshWatchlist(true)
    } else {
      setAnnouncement('Closed Watchlist drawer.')
    }
  }

  async function onToggleHistory(aoiId: string) {
    if (expandedHistoryId === aoiId) {
      setExpandedHistoryId(null)
      return
    }
    setExpandedHistoryId(aoiId)
    if (!snapshotsByAoi[aoiId]) {
      const rows = await listMonitorSnapshots(aoiId, 5)
      setSnapshotsByAoi((prev) => ({ ...prev, [aoiId]: rows }))
    }
  }

  function onExportBrief() {
    const md = formatMonitoringMarkdown(place, monitoring, impact, bundle, activeInsight)
    if (typeof document !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const day = new Date().toISOString().slice(0, 10)
      a.href = url
      a.download = `novus-brief-${slugifyPlace(place.label)}-${day}.md`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    }
    setAnnouncement(`Exported markdown brief for ${place.label}.`)
  }

  const showStatusBanner =
    Boolean(obs.bannerTitle) || dataQuality === 'unavailable' || !weather

  return (
    <div className={s.wrap}>
      <div className={s.srOnly} aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <div className={s.summary}>
        <div className={s.scoreWrap}>
          <span className={cx(s.scoreValue, toneClass(overallLevel))}>{overallScore}</span>
          <span className={s.scoreUnit}>/ 100 OVERALL RISK</span>
        </div>
        <span className={cx(s.level, toneClass(overallLevel))}>
          {overallLevel} · {dominantHazard.label}
        </span>
      </div>

      <div className={s.trustStrip} role="region" aria-label="Telemetry trust and observability">
        <span className={cx(s.trustBadge, trustToneClass(trustTier))}>
          Trust: <b>{trustTier}</b>
        </span>
        <span className={s.metaDivider} aria-hidden>
          ·
        </span>
        <span className={s.trustMeta}>
          Feed: <b>{dataQuality}</b>
        </span>
        <span className={s.metaDivider} aria-hidden>
          ·
        </span>
        <span className={s.trustMeta}>
          Obs: <b>{observedLabel}</b>
        </span>
        <span
          className={cx(
            s.obsBadge,
            obs.tone === 'warn' && s.obsWarn,
            obs.tone === 'sar' && s.obsSar,
          )}
        >
          {obs.tone === 'sar' ? <Glyph name="radar" size={11} /> : null}
          <span>{obs.label}</span>
        </span>
      </div>

      {showStatusBanner ? (
        <div
          className={cx(s.statusBanner, obs.tone === 'sar' && s.statusBannerSar)}
          role="status"
        >
          <div className={s.bannerHead}>
            {obs.bannerTitle ? <strong>{obs.bannerTitle}</strong> : null}
            {dataQuality === 'unavailable' || !weather ? (
              <strong>Weather telemetry unavailable · hazard scoring suspended</strong>
            ) : null}
          </div>
          {observability.reason ? <p className={s.bannerReason}>{observability.reason}</p> : null}
        </div>
      ) : null}

      <div className={s.controls}>
        <div className={s.radii} role="group" aria-label="AOI radius">
          <span className={s.ctrlLabel}>AOI</span>
          {RADII.map((r) => (
            <button
              key={r}
              type="button"
              className={cx(s.chipBtn, radiusKm === r && s.chipActive)}
              aria-pressed={radiusKm === r}
              onClick={() => {
                setRadiusKm(r)
                setAnnouncement(`AOI radius updated to ${r} km.`)
              }}
            >
              {r} <span data-unit>km</span>
            </button>
          ))}
        </div>

        <div className={s.actionGroup}>
          <div className={s.segmented} role="group" aria-label="Hazard display mode">
            <button
              type="button"
              className={cx(s.segBtn, viewMode === 'cards' && s.segActive)}
              aria-pressed={viewMode === 'cards'}
              onClick={() => {
                setViewMode('cards')
                setAnnouncement('Switched to cards view.')
              }}
            >
              Cards
            </button>
            <button
              type="button"
              className={cx(s.segBtn, viewMode === 'table' && s.segActive)}
              aria-pressed={viewMode === 'table'}
              onClick={() => {
                setViewMode('table')
                setAnnouncement('Switched to accessible table view.')
              }}
            >
              Table
            </button>
          </div>

          <button type="button" className={cx(s.chipBtn, pinned && s.chipActive)} onClick={() => void onPin()} aria-pressed={pinned}>
            {pinned ? 'Pinned' : 'Pin AOI'}
          </button>

          <button type="button" className={s.chipBtn} onClick={onExportBrief}>
            <Glyph name="download" size={11} />
            <span>Export Brief (.md)</span>
          </button>

          {onShare ? (
            <button type="button" className={s.chipBtn} onClick={onShare}>
              <Glyph name="share" size={11} />
              <span>Share card</span>
            </button>
          ) : null}

          <button
            ref={watchlistBtnRef}
            type="button"
            className={cx(s.chipBtn, watchlistOpen && s.chipActive)}
            aria-expanded={watchlistOpen}
            aria-controls={watchlistOpen ? watchlistDrawerId : undefined}
            onClick={onToggleWatchlist}
          >
            Watchlist{watchlistItems.length ? ` (${watchlistItems.length}${elevatedItems.length ? ` · ${elevatedItems.length} alert${elevatedItems.length === 1 ? '' : 's'}` : ''})` : ''}
          </button>
        </div>
      </div>

      <div className={s.briefBlock}>
        <p className={s.brief}>
          {segments.map((seg, i) =>
            seg.kind === 'text' ? (
              <Fragment key={i}>{seg.text}</Fragment>
            ) : (
              <button
                key={`${seg.id}-${i}`}
                type="button"
                className={cx(s.citeBtn, selectedCiteId === seg.id && s.citeActive)}
                aria-pressed={selectedCiteId === seg.id}
                aria-expanded={selectedCiteId === seg.id}
                aria-controls={selectedCiteId === seg.id ? evidenceInspectorId : undefined}
                aria-label={`Verify citation ${seg.id}`}
                onClick={(e) => {
                  lastCiteTriggerRef.current = e.currentTarget
                  onToggleCitation(seg.id)
                }}
              >
                {seg.raw}
              </button>
            ),
          )}
          {activeInsight.source === 'gemini' ? <span className={s.aiTag}> · Gemini verified</span> : null}
        </p>

        {selectedCiteId ? (
          <div id={evidenceInspectorId} className={s.inspector} role="region" aria-label="Evidence Inspector">
            <div className={s.inspectorHead}>
              <div className={s.inspectorTitle}>
                <span className={s.inspectorId}>[{selectedCiteId}]</span>
                <span>{selectedEvidence ? selectedEvidence.source : 'Unindexed Evidence'}</span>
              </div>
              <button
                type="button"
                className={s.iconBtn}
                aria-label="Close evidence inspector"
                onClick={() => {
                  setSelectedCiteId(null)
                  setAnnouncement('Closed evidence inspector.')
                  if (lastCiteTriggerRef.current?.isConnected) {
                    lastCiteTriggerRef.current.focus()
                  }
                }}
              >
                <Glyph name="close" size={11} />
              </button>
            </div>
            {selectedEvidence ? (
              <dl className={s.inspectorBody}>
                <div className={s.inspectorRow}>
                  <dt>Metric</dt>
                  <dd>{selectedEvidence.metric}</dd>
                </div>
                <div className={s.inspectorRow}>
                  <dt>Value</dt>
                  <dd>{selectedEvidence.value}</dd>
                </div>
                <div className={s.inspectorRow}>
                  <dt>Observed</dt>
                  <dd>{selectedEvidence.observedAt ? formatObservedUtcAndAge(selectedEvidence.observedAt) : 'Search window aggregate'}</dd>
                </div>
              </dl>
            ) : (
              <p className={s.inspectorMissing}>No matching evidence item was attached for [{selectedCiteId}].</p>
            )}
            <div className={s.inspectorTabs} role="group" aria-label="All evidence items">
              {bundle.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={cx(s.chipBtn, selectedCiteId === item.id && s.chipActive)}
                  aria-pressed={selectedCiteId === item.id}
                  onClick={() => onToggleCitation(item.id)}
                >
                  [{item.id}]
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {viewMode === 'cards' ? (
        <>
          <div className={s.grid}>
            {hazards.map((h) => (
              <div key={h.id} className={s.cell}>
                <div className={s.cellHead}>
                  <span className={s.cellLabel}>{h.label}</span>
                  <span className={cx(s.cellScore, toneClass(h.level))}>
                    {h.score} · {h.level}
                  </span>
                </div>
                <span className={s.cellDriver}>{h.driver}</span>
                <span className={s.cellLimit}>
                  {limitationFor(h)} · {Math.round(h.confidence * 100)}% conf
                </span>
              </div>
            ))}
          </div>

          <div className={s.telemetry}>
            <label className={s.edgeProbe}>GEE <select aria-label="Earth Engine overlay layer" value={geeLayer} onChange={(event) => setGeeLayer(event.target.value as GeeLayer)}>{GEE_LAYERS.map((layer) => <option key={layer} value={layer}>{layer}</option>)}</select></label>
            <span>{geeOverlay?.configured ? (geeOverlay.tileUrlTemplate ? 'GEE TILE READY' : 'GEE TILE UNAVAILABLE') : geeOverlay ? 'GEE unconfigured' : 'GEE probing'}</span>
            {health ? <span className={s.edgeReady}>EDGE READY · FIRMS {health.providers.firmsConfigured ? 'ON' : 'OFF'} · GEMINI {health.providers.geminiConfigured ? 'ON' : 'OFF'} · EARTH ENGINE {health.providers.geeConfigured ? 'ON' : 'OFF'} · SUPABASE {health.providers.supabaseConfigured ? 'ON' : 'OFF'}</span> : null}
            {weather ? (
              <>
                <span>
                  Temp <b>{weather.tempC.toFixed(1)}</b>
                  <span data-unit>°C</span>
                </span>
                {weather.heatIndexC !== undefined ? (
                  <span>
                    Heat Index <b>{weather.heatIndexC.toFixed(1)}</b>
                    <span data-unit>°C</span>
                  </span>
                ) : null}
                <span>
                  RH <b>{weather.humidityPct !== undefined ? `${Math.round(weather.humidityPct)}%` : '—'}</b>
                </span>
                <span>
                  Wind <b>{weather.windSpeedKmh !== undefined ? Math.round(weather.windSpeedKmh) : '—'}</b>
                  {weather.windSpeedKmh !== undefined ? <span data-unit> km/h</span> : null}
                </span>
                <span>
                  Press{' '}
                  {(() => {
                    const p = weather.pressureMslHpa ?? weather.surfacePressureHpa
                    if (p === undefined) return <b>—</b>
                    return (
                      <>
                        <b>{Math.round(p)}</b> <span data-unit>hPa</span>
                        {weather.pressureMslHpa !== undefined ? ' MSL' : ''}
                      </>
                    )
                  })()}
                </span>
                <span>
                  7d Rain <b>{weather.precip7dMm !== undefined ? weather.precip7dMm.toFixed(0) : '—'}</b>
                  {weather.precip7dMm !== undefined ? <span data-unit> mm</span> : null}
                </span>
                <span>
                  30d Rain <b>{weather.precip30dMm !== undefined ? weather.precip30dMm.toFixed(0) : '—'}</b>
                  {weather.precip30dMm !== undefined ? <span data-unit> mm</span> : null}
                </span>
                {weather.soilMoisture !== undefined ? (
                  <span>
                    Soil <b>{Math.round(weather.soilMoisture * 100)}%</b>
                  </span>
                ) : null}
              </>
            ) : (
              <span>
                Weather <b>Unavailable</b>
              </span>
            )}
            {flood ? (
              <>
                <span>
                  GloFAS Discharge <b>{flood.riverDischargeM3s.toFixed(1)}</b>
                  <span data-unit> m³/s</span>
                </span>
                <span>
                  3d Peak <b>{flood.riverDischargeMax3dM3s.toFixed(1)}</b>
                  <span data-unit> m³/s</span>
                  {flood.dischargeAnomalyRatio !== undefined ? ` (${flood.dischargeAnomalyRatio.toFixed(2)}×)` : ''}
                </span>
              </>
            ) : null}
            {air?.usAqi !== undefined ? (
              <span>
                US AQI <b>{Math.round(air.usAqi)}</b>
              </span>
            ) : null}
            {firmsCount !== undefined ? (
              <span>
                FIRMS NOAA-20/21 <b>{firmsCount}</b>
              </span>
            ) : null}
            <span>
              AOI Area <b>{impact.aoiAreaKm2}</b>
              <span data-unit> km²</span>
            </span>
            <span>
              Crop Stress <b>{impact.cropStressLevel}</b>
            </span>
            <span>
              CO₂e Exposed <b>{impact.estimatedCo2eTonnes}</b>
              <span data-unit> t</span>
            </span>
          </div>
          <p className={s.impactLimit}>{impact.limitations}</p>
        </>
      ) : (
        <div className={s.tableWrap} tabIndex={0} role="region" aria-label={`${place.label} hazard and telemetry table`}>
          <table className={s.table}>
            <caption className={s.srOnly}>
              {place.label} multi-hazard scores, telemetry metrics, trust tier, and scientific limitations
            </caption>
            <thead>
              <tr>
                <th scope="col">Metric / Hazard</th>
                <th scope="col">Score / Value</th>
                <th scope="col">Level / Status</th>
                <th scope="col">Driver / Source</th>
                <th scope="col">Limitation / Scope</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Overall Risk Composite</th>
                <td>{overallScore} / 100</td>
                <td className={toneClass(overallLevel)}>{overallLevel} · Trust {trustTier}</td>
                <td>{dominantHazard.label} · Feed {dataQuality}</td>
                <td>Observed {observedLabel}</td>
              </tr>
              {hazards.map((h) => (
                <tr key={h.id}>
                  <th scope="row">{h.label}</th>
                  <td>
                    {h.score} / 100 ({Math.round(h.confidence * 100)}% conf)
                  </td>
                  <td className={toneClass(h.level)}>{h.level}</td>
                  <td>{h.driver}</td>
                  <td>{limitationFor(h)}</td>
                </tr>
              ))}
              <tr>
                <th scope="row">Satellite Observability</th>
                <td>
                  {coverage.opticalScenes} optical ({coverage.clearOpticalScenes} clear) · {coverage.radarScenes} SAR
                </td>
                <td>{obs.label}</td>
                <td>
                  {coverage.cloudCoverAvgPct !== undefined ? `${coverage.cloudCoverAvgPct}% mean cloud` : `${coverage.geoWatchers} GEO watchers`}
                </td>
                <td>{observability.reason ?? 'Optical and Sentinel-1 SAR pass inventory'}</td>
              </tr>
              <tr>
                <th scope="row">Surface Weather</th>
                <td>
                  {weather
                    ? `${weather.tempC.toFixed(1)} °C${weather.heatIndexC !== undefined ? ` (HI ${weather.heatIndexC.toFixed(1)} °C)` : ''} · RH ${weather.humidityPct !== undefined ? `${Math.round(weather.humidityPct)}%` : '—'} · Wind ${weather.windSpeedKmh !== undefined ? `${Math.round(weather.windSpeedKmh)} km/h` : '—'}`
                    : '—'}
                </td>
                <td>{weather ? 'Live' : 'Offline'}</td>
                <td>
                  {weather
                    ? `${pressureDisplay(monitoring)} · 7d ${weather.precip7dMm !== undefined ? `${weather.precip7dMm.toFixed(0)} mm` : '—'} · 30d ${weather.precip30dMm !== undefined ? `${weather.precip30dMm.toFixed(0)} mm` : '—'}${weather.soilMoisture !== undefined ? ` · Soil ${Math.round(weather.soilMoisture * 100)}%` : ''}`
                    : 'Open-Meteo Forecast'}
                </td>
                <td>Observed {weather ? formatObservedUtcAndAge(weather.observedAt) : '—'}</td>
              </tr>
              {flood ? (
                <tr>
                  <th scope="row">GloFAS River Discharge</th>
                  <td>
                    {flood.riverDischargeM3s.toFixed(1)} m³/s (3d peak {flood.riverDischargeMax3dM3s.toFixed(1)} m³/s)
                  </td>
                  <td>{flood.dischargeAnomalyRatio !== undefined ? `${flood.dischargeAnomalyRatio.toFixed(2)}× median` : 'Active'}</td>
                  <td>Open-Meteo Copernicus GloFAS</td>
                  <td>{HAZARD_LIMITATIONS.flood}</td>
                </tr>
              ) : null}
              {air?.usAqi !== undefined ? (
                <tr>
                  <th scope="row">Air Quality (US AQI)</th>
                  <td>{Math.round(air.usAqi)}</td>
                  <td>{air.category}</td>
                  <td>Open-Meteo Air Quality</td>
                  <td>Observed {formatObservedUtcAndAge(air.observedAt)}</td>
                </tr>
              ) : null}
              {firmsCount !== undefined ? (
                <tr>
                  <th scope="row">Active Thermal Hotspots</th>
                  <td>{firmsCount}</td>
                  <td>{firmsCount > 0 ? 'Detected' : 'None'}</td>
                  <td>NASA FIRMS VIIRS NOAA-20/21 (375 m)</td>
                  <td>Detects thermal anomalies; misses sub-pixel or cloud-masked fires</td>
                </tr>
              ) : null}
              <tr>
                <th scope="row">AOI Exposure &amp; Impact</th>
                <td>
                  {impact.aoiAreaKm2} km² · {impact.elevatedAreaHa} ha · {impact.estimatedCo2eTonnes} tCO₂e
                </td>
                <td>
                  Crop {impact.cropStressLevel} · Runoff {impact.waterRunoffPressure}
                </td>
                <td>{impact.methodology}</td>
                <td>{impact.limitations}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {watchlistOpen ? (
        <div id={watchlistDrawerId} className={s.watchlistDrawer} role="region" aria-label="Pinned AOI Watchlist">
          <div className={s.drawerHead}>
            <span className={s.ctrlLabel}>Pinned Watchlist</span>
            <WatchlistFilterControls
              filter={watchlistFilter}
              alertCount={elevatedItems.length}
              onChange={(filter) => {
                setWatchlistFilter(filter)
                setAnnouncement(filter === 'alerts'
                  ? `Showing ${elevatedItems.length} elevated hazard alert${elevatedItems.length === 1 ? '' : 's'}.`
                  : `Showing all ${watchlistItems.length} pinned Watchlist sites.`)
              }}
            />
            <div className={s.drawerActions}>
              <button type="button" className={s.chipBtn} onClick={() => void refreshWatchlist(true)}>
                Refresh
              </button>
              <button
                type="button"
                className={s.iconBtn}
                aria-label="Close watchlist drawer"
                onClick={() => {
                  setWatchlistOpen(false)
                  setAnnouncement('Closed Watchlist drawer.')
                  watchlistBtnRef.current?.focus()
                }}
              >
                <Glyph name="close" size={11} />
              </button>
            </div>
          </div>

          {watchlistLoading ? (
            <p className={s.drawerEmpty}>Loading pinned sites...</p>
          ) : watchlistFilter === 'alerts' && visibleWatchlistItems.length === 0 ? (
            <p className={s.drawerEmpty}>0 elevated hazard alerts · no HIGH or EXTREME AOIs are pinned.</p>
          ) : watchlistItems.length === 0 ? (
            <p className={s.drawerEmpty}>No pinned AOIs yet. Select Pin AOI to add {place.label}.</p>
          ) : (
            <ul className={s.watchlist}>
              {visibleWatchlistItems.map((item) => {
                const snaps = snapshotsByAoi[item.id]
                const showHist = expandedHistoryId === item.id
                return (
                  <li key={item.id} className={s.watchItem}>
                    <div className={s.watchRow}>
                      {onSelectPlace ? (
                        <button
                          type="button"
                          className={s.watchSelectBtn}
                          onClick={() =>
                            onSelectPlace({
                              lat: item.lat,
                              lon: item.lon,
                              label: item.label,
                              source: 'search',
                            })
                          }
                        >
                          <span className={s.watchName}>{item.label}</span>
                          <span className={s.watchMeta}>
                            {item.lat.toFixed(2)}, {item.lon.toFixed(2)} · {item.radiusKm} <span data-unit>km</span> · {item.dominantHazard}
                          </span>
                        </button>
                      ) : (
                        <div className={s.watchStatic}>
                          <span className={s.watchName}>{item.label}</span>
                          <span className={s.watchMeta}>
                            {item.lat.toFixed(2)}, {item.lon.toFixed(2)} · {item.radiusKm} <span data-unit>km</span> · {item.dominantHazard}
                          </span>
                        </div>
                      )}
                      <div className={s.watchRight}>
                        <span className={cx(s.watchScore, toneClass(item.overallLevel))}>
                          {item.overallScore} · {item.overallLevel}
                        </span>
                        <button
                          type="button"
                          className={s.chipBtn}
                          aria-expanded={showHist}
                          onClick={() => void onToggleHistory(item.id)}
                        >
                          History
                        </button>
                      </div>
                    </div>
                    {showHist ? (
                      <div className={s.snapshotBox}>
                        {!snaps ? (
                          <span className={s.watchMeta}>Loading snapshots...</span>
                        ) : snaps.length === 0 ? (
                          <span className={s.watchMeta}>No stored snapshot history for this AOI.</span>
                        ) : (
                          <ul className={s.snapshotList}>
                            {snaps.map((snap) => (
                              <li key={snap.id} className={s.snapshotItem}>
                                <span>{formatObservedUtcAndAge(snap.capturedAt)}</span>
                                <span>
                                  {snap.overallScore}/100 ({snap.overallLevel}) · {snap.dominantHazard}
                                  {snap.tempC !== undefined ? ` · ${snap.tempC.toFixed(1)}°C` : ''}
                                  {snap.firmsCount > 0 ? ` · ${snap.firmsCount} FIRMS` : ''}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  )
}
