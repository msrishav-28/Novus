/**
 * Hungarian copy for the app's own words (src/app; see docs/i18n/hu.md §1.1, §1.3, §2.3, §3.1, §3.7): the fault
 * notice, the controller's progress lines and the browser tab's title.
 *
 * Why it reads this way: a fault says what happened and then the one action, in te, with no apology («Nem sikerült…»,
 * «Próbáld újra»; never «Sajnos», «Kérjük»). The fallback is «Hiba történt.», never «Valami hiba történt»: that
 * «valami» would echo the hero (§2.3). The retry button is «Újra», the guide's word for "Try again" on a button
 * (§1.3), which also fits half a phone's card; while it runs it is a verbal noun with an ellipsis («Próbálkozás…»,
 * §1.1 status lines; «Újrapróbálkozás…» is wider than that half). «Vissza» is the standard word for Back. The compute
 * fault names the place as «ehhez a helyhez» (the case sits on our noun, §5.1). The readout's rows are log lines in
 * noun style, as the engine's are (§3.7): «Pályaelemek betöltése», «Jelentés kész». The tab title is the boot title,
 * character for character (src/i18n/hu/boot.ts). The stats keep logging the ENGLISH sentence of each ref
 * (en/app.ts), so these words can change without splitting the admin page's counts.
 */
import type en from '../en/app'

const app: typeof en = {
  documentTitle: 'Novus · A Föld élő megfigyelése a világűrből',

  notice: {
    label: 'Hiba',
    fallback: 'Hiba történt.',
    tryAgain: 'Újra',
    trying: 'Próbálkozás…',
    back: 'Vissza',
  },

  faults: {
    catalog: 'Nem sikerült betölteni a pályakatalógust. Ellenőrizd a kapcsolatod, és próbáld újra.',
    compute: 'Hiba történt, miközben ehhez a helyhez számoltuk az áthaladásokat. Próbáld újra egy pillanat múlva.',
  },

  progress: {
    catalog: 'Pályaelemek betöltése',
    done: 'Jelentés kész',
  },
}
export default app
