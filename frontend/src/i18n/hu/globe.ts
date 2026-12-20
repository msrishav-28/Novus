/**
 * Hungarian copy for the globe's own words (see docs/i18n/hu.md §1.1, §3.7, §4.1, §5.1, §6.3): the satellite callouts,
 * the capture line, the acquisition countdown, the dropped pin's card and the no-3D note.
 *
 * Why nouns: the callouts are mono labels on the scene (uppercased by CSS, so stored in sentence case), and one event
 * gets one word. The moment of the picture is «Felvétel», the glossary's word for an image and the lane's own label,
 * in the callout, the capture line and the countdown alike; the moment it happens is the participle «Rögzítve»
 * (§1.1: a participle when done; «rögzít» is the guide's verb for a camera recording a spot). Closest approach is
 * «Legközelebb» (§4.1). Satellite names in these rows are bare, after the middle dot (§5.2: labels take no article).
 * A clock is tied to its zone and a number to its unit by a no-break space (§6.7); the altitude slot is handed back
 * as the very part it was given (the frame loop finds it by identity).
 *
 * The pin is «jelölő» (§4.1), dropped: «letűzve». Its place opens the arrow's name and the spoken line, bare, before
 * a colon (§5.1: the place comes first; a name that ends in a full stop, «Washington, D.C.», then never meets the
 * sentence's own), and after it the spot is «fölötte». Coordinates are no name: they follow the colon («Jelölő
 * letűzve: 43.4723°N 80.5449°W.»). The arrow's name is a te imperative («…: mutasd, …»), because it is an
 * invitation, not a standard command (§1.3); the × is the action noun «Jelölő eltávolítása». The key is «az Entert»:
 * a suffix on a key's name, which is ours, not a runtime slot. The move hint leads with what it is for
 * («Áthelyezés:»), then the te imperative, and says where to hold («máshol») rather than what: the pin goes where
 * the finger is, and the caption must fit a 320 px phone on one line (269 px with its padding; with «a földgömböt»
 * it was 317). The no-3D reason says the browser has no WebGL 2 («nincs») where English says it is off: «ki van
 * kapcsolva» does not fit a 375 px phone on one line, and «nincs» is true whichever way the browser lacks it. The
 * browser is the reader's («A böngésződben», §1.4), which is also shorter than the English line.
 */
import type en from '../en/globe'
import { fmt } from '@shared/i18n/format'
import type { Part, Rich } from '@shared/i18n/parts'

const f = fmt('hu')

const globe: typeof en = {
  // ── Satellite callouts ──
  noradName: (id: string) => `NORAD ${id}`,
  calloutMeta: (norad: Part, altitude: Part): Rich => ['NORAD ', norad, ' · ', altitude, '\u00a0km'],
  calloutMetaImaged: (norad: Part, altitude: Part, imaged: string): Rich => ['NORAD ', norad, ' · ', altitude, '\u00a0km', ' · ', imaged],
  calloutMetaCompact: (altitude: Part): Rich => ['· ', altitude, '\u00a0km'],
  imaged: (clock: string, zone: string) => `Felvétel ${clock}\u00a0${zone}`,
  imagedAbout: (clock: string, zone: string) => `Felvétel ≈ ${clock}\u00a0${zone}`,

  // ── The capture line ──
  acquired: (clock: string, zone: string, resolution: string) => `Felvétel ${clock}\u00a0${zone} · ${resolution}`,
  acquiredAbout: (clock: string, zone: string, resolution: string) => `Felvétel ≈ ${clock}\u00a0${zone} · ${resolution}`,
  resolutionM: (metres: number) => `${f.int(metres)}\u00a0m`,
  resolutionKm: (km: number) => `${f.int(km)}\u00a0km`,

  // ── The acquisition countdown ──
  acquisitionOf: (satellite: string) => `Felvétel · ${satellite}`,
  closestApproachOf: (satellite: string) => `Legközelebb · ${satellite}`,
  acquiredNow: 'Rögzítve',
  closestApproachNow: 'Legközelebb',

  pin: {
    card: 'Letűzött jelölő',
    naming: 'Név keresése…',
    noName: 'Nincs közeli helynév',
    placeTitle: (name: string, area: string) => `${name}, ${area}`,
    // The place first, bare, before a colon: «mi haladt el Eiffel-torony fölött» would miss its article (§5.1).
    searchAria: (place: string) => `${place}: mutasd, mi haladt el fölötte`,
    searchTitle: 'Keresés itt (Enter)',
    removeAria: 'Jelölő eltávolítása',
    removeTitle: 'Jelölő eltávolítása (Esc)',
    moveHint: 'Áthelyezés: tartsd nyomva máshol',
    droppedAt: (coords: string) => `Jelölő letűzve: ${coords}.`,
    droppedIn: (place: string) => `${place}: jelölő letűzve. Nyomd meg az Entert vagy a nyilat, hogy lásd, mi haladt el fölötte.`,
    droppedUnnamed: 'Jelölő letűzve. Nyomd meg az Entert vagy a nyilat, hogy lásd, mi haladt el fölötte.',
  },

  noGl: {
    title: 'A 3D nézet nem érhető el',
    reason: 'A böngésződben nincs WebGL 2',
  },
}
export default globe
