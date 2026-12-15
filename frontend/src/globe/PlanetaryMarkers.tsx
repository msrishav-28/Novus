/**
 * Planetary hazard markers (ported from sentinel-main's GlobeView HazardBlip vocabulary): a quiet field of
 * severity-coded surface blips for external planetary events — volcanoes, storms, floods — that are not part of
 * the satellite pass choreography.
 *
 * Everything is instanced: one dot mesh, one thin ring mesh and one invisible hit sphere per marker set, so a
 * hundred hazards cost three draw calls. Markers lie flat in the tangent plane at radius MARKER_R (just above
 * the clouds), coloured from the palette by severity — bone for 1–2, warn for 3, signal for 4–5 — with no glow,
 * no bloom, no sprites: an instrument readout, not a decoration. The planet's own depth occludes the far side.
 *
 * Clicking a marker calls onSelect(marker); e.stopPropagation keeps the press from reaching the globe's
 * pan/zoom gestures.
 */
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  CircleGeometry,
  Color,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Quaternion,
  RingGeometry,
  SphereGeometry,
  Vector3,
} from 'three'
import { latLonToWorld } from '@/lib/geo'
import { palette } from '@/ui/system/palette'

export interface PlanetaryGlobeMarker {
  id: string
  lat: number
  lon: number
  severity: 1 | 2 | 3 | 4 | 5
  code: string
  title: string
}

interface Props {
  markers: PlanetaryGlobeMarker[]
  visible?: boolean
  onSelect?: (marker: PlanetaryGlobeMarker) => void
}

/** Just above the surface (Earth radius = 1), like the pin's LIFT. */
const MARKER_R = 1.006
/** Dot radius in world units; the ring is a thin band just outside it. */
const DOT_R = 0.004
const RING_INNER = 0.74
const RING_R = 0.0095
/** Invisible pick sphere, sized for a fingertimny-ish target on a unit globe. */
const HIT_R = 0.022
/** Per-severity colour: quiet bone → caution warn → alert signal. */
const severityColor = (s: PlanetaryGlobeMarker['severity']): string =>
  s >= 4 ? palette.signal : s === 3 ? palette.warn : palette.bone

const _d = new Vector3()
const _east = new Vector3()
const _north = new Vector3()
const _q = new Quaternion()
const _m = new Matrix4()
const _s = new Vector3()
const _p = new Vector3()

/** Tangent frame at (lat, lon): +Z = surface normal, quad XY = east/north — as PinMarker/PlaceMarker. */
function tangentBasis(lat: number, lon: number): Matrix4 {
  latLonToWorld(lat, lon, 1, _d)
  _east.set(_d.z, 0, -_d.x)
  if (_east.lengthSq() < 1e-12) _east.set(0, 0, -1)
  _east.normalize()
  _north.crossVectors(_d, _east)
  return _m.makeBasis(_east, _north, _d)
}

export function PlanetaryMarkers({ markers, visible = true, onSelect }: Props) {
  const dotRef = useRef<InstancedMesh>(null)
  const ringRef = useRef<InstancedMesh>(null)
  const hitRef = useRef<InstancedMesh>(null)

  const dotGeo = useMemo(() => new CircleGeometry(1, 20), [])
  const ringGeo = useMemo(() => new RingGeometry(RING_INNER, 1, 28), [])
  const hitGeo = useMemo(() => new SphereGeometry(1, 8, 8), [])
  const dotMat = useMemo(
    () => new MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0.9 }),
    [],
  )
  const ringMat = useMemo(
    () =>
      new MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        opacity: 0.38,
        side: DoubleSide, // a hairline ring reads from grazing angles too
      }),
    [],
  )
  const hitMat = useMemo(
    () => new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    [],
  )

  useEffect(
    () => () => {
      dotGeo.dispose()
      ringGeo.dispose()
      hitGeo.dispose()
      dotMat.dispose()
      ringMat.dispose()
      hitMat.dispose()
    },
    [dotGeo, ringGeo, hitGeo, dotMat, ringMat, hitMat],
  )

  // Write every instance's matrix + colour once per marker-set change (positions never animate).
  useEffect(() => {
    const dot = dotRef.current
    const ring = ringRef.current
    const hit = hitRef.current
    if (!dot || !ring || !hit) return
    const n = markers.length
    dot.count = ring.count = hit.count = n
    for (let i = 0; i < n; i++) {
      const m = markers[i]
      latLonToWorld(m.lat, m.lon, MARKER_R, _p)
      _q.setFromRotationMatrix(tangentBasis(m.lat, m.lon))
      _m.compose(_p, _q, _s.set(DOT_R, DOT_R, DOT_R))
      dot.setMatrixAt(i, _m)
      _m.compose(_p, _q, _s.set(RING_R, RING_R, RING_R))
      ring.setMatrixAt(i, _m)
      _m.compose(_p, _q, _s.set(HIT_R, HIT_R, HIT_R))
      hit.setMatrixAt(i, _m)
      const c = new Color(severityColor(m.severity))
      dot.setColorAt(i, c)
      ring.setColorAt(i, c)
    }
    dot.instanceMatrix.needsUpdate = true
    ring.instanceMatrix.needsUpdate = true
    hit.instanceMatrix.needsUpdate = true
    if (dot.instanceColor) dot.instanceColor.needsUpdate = true
    if (ring.instanceColor) ring.instanceColor.needsUpdate = true
  }, [markers])

  // A whisper of life: a slow opacity breathe on the shared materials, no spin, no glow.
  useFrame((state) => {
    if (!visible) return
    const t = state.clock.elapsedTime
    const breathe = 0.86 + 0.14 * Math.sin(t * 1.6)
    if (dotRef.current) (dotRef.current.material as MeshBasicMaterial).opacity = 0.72 + 0.18 * breathe
    if (ringRef.current) (ringRef.current.material as MeshBasicMaterial).opacity = 0.3 + 0.1 * breathe
  })

  const onPick = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    const i = e.instanceId
    if (i === undefined || !onSelect) return
    const m = markers[i]
    if (m) onSelect(m)
  }

  return (
    <group visible={visible}>
      <instancedMesh
        ref={dotRef}
        args={[dotGeo, dotMat, markers.length]}
        renderOrder={6}
        frustumCulled={false}
      />
      <instancedMesh
        ref={ringRef}
        args={[ringGeo, ringMat, markers.length]}
        renderOrder={6}
        frustumCulled={false}
      />
      <instancedMesh
        ref={hitRef}
        args={[hitGeo, hitMat, markers.length]}
        onPointerDown={onPick}
        frustumCulled={false}
      />
    </group>
  )
}
