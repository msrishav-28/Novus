/**
 * The Hungarian bundle: every namespace of the hu copy in one module, so the language is ONE chunk that index.html's
 * boot script starts downloading beside the app (src/i18n/runtime.ts) and main.tsx awaits before the first render. A
 * Hungarian reader never sees English flash before «Valami figyelt téged a héten», and no message waits on a second
 * request.
 *
 * Each key is the namespace's file name, which is the key its English file declares with ns() (src/i18n/en/*.ts), so
 * runtime.msgs() finds a namespace by the same word in every language; a missing key would fall back to English for
 * that namespace only. Every file is typed against its English (`typeof en`), so a missing message or a changed
 * parameter is a compile error here, not a blank on screen.
 *
 * Two things live outside this folder, beside the server's copy, because the server prints the same words and cannot
 * import the app's catalogs: the card (api/_lib/i18n/card/hu.ts, the very module the server reads, listed here as
 * `card`) and the article a Hungarian sentence puts before a satellite's name (api/_lib/i18n/card/huNames.ts: *a
 * Sentinel-2C*, *az ISS*), which the namespaces here and the card both call. The place names are a chunk of their own
 * (./exonyms.ts): `ready` is what a switch to Hungarian waits for besides this bundle. The style guide behind every
 * word is docs/i18n/hu.md.
 */
import type { Bundle } from '../runtime'
import switcher from './switcher'
import landing from './landing'
import hud from './hud'
import system from './system'
import time from './time'
import app from './app'
import globe from './globe'
import geo from './geo'
import gallery from './gallery'
import lightbox from './lightbox'
import passView from './passView'
import share from './share'
import timelapse from './timelapse'
import about from './about'
import sats from './sats'
import places from './places'
import results from './results'
import verdicts from './verdicts'
import pass from './pass'
import engine from './engine'
import exonyms from './exonyms'
import card from '@shared/i18n/card/hu'

export default {
  switcher,
  landing,
  hud,
  system,
  time,
  app,
  globe,
  geo,
  gallery,
  lightbox,
  passView,
  share,
  timelapse,
  about,
  sats,
  places,
  results,
  verdicts,
  pass,
  engine,
  exonyms,
  card,
} satisfies Bundle
/** Before a switch to this language shows it: its place names (./exonyms.ts, a chunk of its own). */
export const ready = (): Promise<void> => exonyms.load?.() ?? Promise.resolve()
