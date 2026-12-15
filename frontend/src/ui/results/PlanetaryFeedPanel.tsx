import { useEffect, useId, useState } from 'react'
import { useApp } from '@/state/store'
import type { Place } from '@/types'
import { fetchPlanetaryHazards, type PlanetaryHazard, type PlanetaryResponse } from '@/monitoring/planetaryClient'
import s from './PlanetaryFeedPanel.module.css'

type FeedFilter = 'nearby' | 'global' | 'notices'

const FILTERS: { id: FeedFilter; label: string }[] = [
  { id: 'nearby', label: 'NEARBY' },
  { id: 'global', label: 'GLOBAL' },
  { id: 'notices', label: 'NOTICES' },
]

const KIND_CODES: Record<string, string> = {
  earthquake: 'EQ',
  wildfire: 'WF',
  volcano: 'VC',
  severeStorm: 'ST',
  flood: 'FL',
  landslide: 'LS',
  drought: 'DR',
  seaLakeIce: 'IC',
  dustHaze: 'HZ',
  extremeHeat: 'HT',
  extremeCold: 'CL',
  globalWarming: 'GW',
  ozone: 'OZ',
}

function telemetryCode(hazard: PlanetaryHazard): string {
  return (hazard.code || KIND_CODES[hazard.kind] || hazard.kind.slice(0, 2)).toUpperCase().slice(0, 2)
}

function eventIsoTime(observedAt: number): string | undefined {
  if (!Number.isFinite(observedAt)) return undefined
  const date = new Date(observedAt)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

function eventTime(observedAt: number): string {
  const iso = eventIsoTime(observedAt)
  return iso ? `${iso.slice(0, 16).replace('T', ' ')} UTC` : '—'
}

function displayedHazards(data: PlanetaryResponse | null, filter: FeedFilter): PlanetaryHazard[] {
  if (!data) return []
  if (filter === 'nearby') return data.nearby
  const events = new Map<string, PlanetaryHazard>()
  for (const hazard of [...data.hazards, ...data.nearby]) {
    if (filter === 'notices' && !hazard.noticeReason) continue
    if (!events.has(hazard.id)) events.set(hazard.id, hazard)
  }
  return [...events.values()].sort((a, b) => b.severity - a.severity || b.observedAt - a.observedAt)
}

export interface PlanetaryFeedPanelProps {
  lat: number
  lon: number
  placeLabel: string
  onSelectPlace?: (place: Place) => void
}

export function PlanetaryFeedPanel({ lat, lon, placeLabel, onSelectPlace }: PlanetaryFeedPanelProps) {
  const [data, setData] = useState<PlanetaryResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<FeedFilter>('nearby')
  const [expanded, setExpanded] = useState(true)
  const contentId = useId()

  useEffect(() => {
    const controller = new AbortController()
    setData(null)
    setLoading(true)
    const timeout = window.setTimeout(() => {
      void fetchPlanetaryHazards(lat, lon, 500, controller.signal).then((result) => {
        if (controller.signal.aborted) return
        setData(result)
        setLoading(false)
        if (result?.hazards.length) {
          useApp.getState().setPlanetaryMarkers(
            result.hazards.map((h) => ({
              id: h.id,
              lat: h.lat,
              lon: h.lng,
              severity: h.severity,
              code: telemetryCode(h),
              title: h.title,
            })),
          )
        }
      })
    }, 220)

    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [lat, lon])

  const events = displayedHazards(data, filter)
  const sourceStatus = data
    ? `USGS ${data.sourceOk.USGS ? 'LIVE' : 'OFF'} · EONET ${data.sourceOk.EONET ? 'LIVE' : 'OFF'}`
    : loading
      ? 'USGS · EONET / ACQUIRING'
      : 'USGS · EONET / UNAVAILABLE'

  function inspect(hazard: PlanetaryHazard) {
    onSelectPlace?.({
      lat: hazard.lat,
      lon: hazard.lng,
      label: hazard.title,
      source: 'search',
    })
  }

  return (
    <section className={s.panel} aria-label={`Planetary hazard stream for ${placeLabel}`}>
      <header className={s.header}>
        <div className={s.heading}>
          <span className={s.title}>PLANETARY STREAM</span>
          <span className={s.sourceStatus} aria-live="polite">
            {sourceStatus}
          </span>
        </div>
        <button
          type="button"
          className={s.collapseButton}
          aria-expanded={expanded}
          aria-controls={contentId}
          onClick={() => setExpanded((open) => !open)}
        >
          {expanded ? '−' : '+'}
          <span className={s.srOnly}>{expanded ? 'Collapse' : 'Expand'} planetary stream</span>
        </button>
      </header>

      {expanded ? (
        <div id={contentId} className={s.content}>
          <div className={s.filterBar} aria-label="Filter planetary events">
            <span className={s.filterLabel}>FILTER</span>
            <div className={s.filters} role="group" aria-label="Event filter">
              {FILTERS.map(({ id, label }) => (
                <button
                  type="button"
                  key={id}
                  className={`${s.filterButton} ${filter === id ? s.filterActive : ''}`}
                  aria-pressed={filter === id}
                  onClick={() => setFilter(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <ul className={s.events} aria-live="polite">
            {events.map((hazard) => (
              <li className={s.event} key={hazard.id}>
                <span className={s.code} aria-label={`${hazard.kind} telemetry code`}>
                  {telemetryCode(hazard)}
                </span>
                <div className={s.eventBody}>
                  <div className={s.eventTitleLine}>
                    <span className={s.eventTitle}>{hazard.title}</span>
                    {hazard.source === 'INDICATOR' ? <span className={s.indicator}>INDICATOR</span> : null}
                    {hazard.noticeReason ? <span className={s.notice}>{hazard.noticeReason}</span> : null}
                  </div>
                  <div className={s.telemetry}>
                    <span className={`${s.severity} ${s[`severity${hazard.severity}`]}`}>S{hazard.severity}</span>
                    <span>{hazard.distanceKm !== undefined ? `${hazard.distanceKm.toFixed(1)} km` : '— km'}</span>
                    {hazard.magnitude !== undefined ? (
                      <span>
                        {hazard.magnitude.toFixed(1)}
                        {hazard.magnitudeUnit ? <> <span data-unit>{hazard.magnitudeUnit}</span></> : null}
                      </span>
                    ) : null}
                    <time dateTime={eventIsoTime(hazard.observedAt)}>{eventTime(hazard.observedAt)}</time>
                  </div>
                </div>
                {onSelectPlace ? (
                  <button type="button" className={s.inspectButton} onClick={() => inspect(hazard)}>
                    Inspect
                  </button>
                ) : null}
              </li>
            ))}
            {!events.length ? (
              <li className={s.emptyState}>
                {loading ? 'ACQUIRING HAZARD FEEDS' : data ? 'NO NOTICES IN THIS FILTER' : 'STREAM UNAVAILABLE'}
              </li>
            ) : null}
          </ul>

          <div className={s.footer}>
            <span>{placeLabel}</span>
            <span>{events.length} {events.length === 1 ? 'EVENT' : 'EVENTS'}</span>
          </div>
        </div>
      ) : null}
    </section>
  )
}
