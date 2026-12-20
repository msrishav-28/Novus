/**
 * The three Spanish words on screen before the app's script runs (src/i18n/bootText.ts inlines them next to the
 * loading screen; see docs/i18n/es.md §3.1 and the decisions log, item 39).
 *
 * Why these forms: the loading screen's name is an action in progress with the brand as its object (*Cargando
 * Novus*; the brand is never translated and takes no article). The slow line is one short centred mono line under
 * the wordmark, so it is two plain clauses with a comma and no verb in the first (*Conexión lenta, todavía cargando*),
 * uppercased by CSS with its accents kept. The tab title is the hero in plain text, exactly as the app's own
 * `app.documentTitle` sets it once it runs, so the tab never changes words: the brand first, a middle dot, then *Algo
 * te observó esta semana* without the emphatic *a ti*, which only the serif accent needs, and without a full stop.
 *
 * vite.config.ts loads this file through bootText.ts, so the import names its extension, as Vite's native config
 * loader needs.
 */
import type { BootText } from '../bootText.ts'

const loading = 'Cargando Novus'
const slow = 'Conexión lenta, todavía cargando'
const title = 'Novus · La Tierra, observada en directo desde la órbita'

export default { loading, slow, title } satisfies BootText
