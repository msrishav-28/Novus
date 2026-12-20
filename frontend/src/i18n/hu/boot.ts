/**
 * The three Hungarian strings the loading screen shows before the app runs (src/i18n/bootText.ts; docs/i18n/hu.md
 * §3.1, which gives all three word for word). They are read before any bundle loads, so they live apart from it.
 *
 * Why these words: the loading screen's name is a status, so it is the verbal noun with the brand as its bare
 * possessor («A Novus betöltése»: the suffix lands on our noun, never on the brand, §2.3). The slow line shows
 * before any web font is certain, so it has no «ő» and no «ű»: the double acute is in the faces' latin-ext files, and
 * a letter from a fallback face would sit in the middle of a mono line. That rules out «töltődik» and «betöltődés»;
 * «a betöltés még tart» says the same with letters every face has (á, é, ú). No apology and no «kérjük, várj». The tab
 * title is the brand, then the hero's sentence without its full stop (a tab title takes none), word for word as
 * app.documentTitle writes it, so the title does not change when the app takes over.
 */
import type { BootText } from '../bootText.ts'

export default {
  loading: 'A Novus betöltése',
  slow: 'Lassú kapcsolat, a betöltés még tart',
  title: 'Novus · A Föld élő megfigyelése a világűrből',
} satisfies BootText
