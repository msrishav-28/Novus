/**
 * Polish copy for the About page (see docs/i18n/pl.md §1, §3.6, §3.9, §4.2, §8): every heading, paragraph, fact,
 * credit and key.
 *
 * Why it reads this way: About is the owner's plain voice, so it speaks to one person with a lowercase «ty» and as
 * «my» in the present tense («Liczymy…», «Niczego nie dodajemy»), in short sentences. The reader is never the subject
 * of a past tense (their gender is unknown, §1.4): «Jeśli twoje miejsce było w zasięgu», «wybrany przez ciebie
 * przelot», «Czy mnie widać?». Satellites stand behind a classifier when a verb or a preposition needs them
 * («Satelita Sentinel-1», «z satelitów Landsat»), and service names behind theirs («do usług Open-Meteo, Photon lub
 * Nominatim», «z serwisu CelesTrak»), so no foreign name is ever declined (§4.2). The quoted verdict is its exact
 * title in „ ” (§3.6). Nothing says «śledzić» (§8): the orbits come from the Space Force's «obserwacje». The catalog
 * line counts objects in pl's four forms after «wczytała» and hangs the stamp on «z kopii pobranej», which agrees with
 * «kopia» and so with nothing that varies. The privacy rows promise exactly what the English does, with no legal
 * vocabulary. Licence lines, product, agency and person names stay as they are; OpenStreetMap's credit takes the form
 * OSM gives for Polish. One-letter words and a number's unit are tied by a no-break space (§6.3).
 */
import type en from '../en/about'
import type { AboutPart, LinkPart } from '../en/about'
import { fmt } from '@shared/i18n/format'
import { accent, num, type Part, type Rich } from '@shared/i18n/parts'

const f = fmt('pl')

const link = (...parts: Part[]): LinkPart => ({ link: parts })

/** A count as it is set: grouped from five digits («16 893»), a fraction kept (its plural form is `other`). */
const count = (n: number) => (Number.isInteger(n) ? f.int(n) : f.dec(n, 1))
/** The object of «wczytała»: «1 obiekt · 3 obiekty · 16 893 obiekty · 12 847 obiektów · 1,5 obiektu» */
const objects = (n: number) => f.plural(n, { one: 'obiekt', few: 'obiekty', many: 'obiektów', other: 'obiektu' })

const about: typeof en = {
  bar: 'O projekcie',
  close: 'Zamknij',
  sectionsLabel: 'Sekcje',
  title: [['Jak to'], [accent('działa'), '.']] as Rich[],
  lede: 'Wybierz obszar zainteresowania w dowolnym miejscu na Ziemi, podając nazwę, współrzędne, prostokąt lub GeoJSON. Novus łączy bieżące dane o zagrożeniach środowiskowych, geometrię przelotów satelitów i publiczne zobrazowania satelitarne, korzystając wyłącznie z publicznych danych.',

  sections: {
    short: 'W skrócie',
    method: 'Jak Novus monitoruje obszar',
    words: 'Co znaczą etykiety',
    accuracy: 'Ograniczenia i dokładność',
    privacy: 'Prywatność',
    credits: 'Źródła',
    keys: 'Klawiatura',
  },

  short: {
    live: {
      term: 'Czy to na żywo?',
      text: 'Dane środowiskowe są stale aktualizowane: pogoda i jakość powietrza Open-Meteo oraz przepływy rzeczne GloFAS, ogniska ciepła NASA FIRMS, trzęsienia ziemi USGS i zdarzenia NASA EONET. Optyczne zobrazowania satelitarne trafiają do publicznych archiwów od kilku godzin do kilku dni po wykonaniu.',
    },
    seeMe: {
      term: 'Co można rozpoznać na zobrazowaniu?',
      text: 'Publiczne zobrazowania optyczne Sentinel-2 mają rozdzielczość 10 m na piksel, a Landsat i Sentinel-1 — 15–20 m, więc nie da się rozpoznać pojedynczych osób ani pojazdów. Novus sprawdza obszary o promieniu 10, 25 lub 50 km pod kątem warunków środowiskowych, a nie do nadzoru.',
    },
    every: {
      term: 'Jakie sensory i satelity są śledzone?',
      text: 'Około 400 publicznych satelitów obrazujących, radarowych, meteorologicznych i załogowych z CelesTrak, a także aktywne sensory termiczne VIIRS na NOAA-20 i NOAA-21. Wycofane w 2026 r. źródła MODIS Terra i VIIRS S-NPP pomijamy; cele wojskowych i prywatnych zleceń nie są publiczne.',
    },
  },

  method: {
    orbits: [
      'Każdy obiekt na orbicie ma publiczny zestaw liczb, który opisuje jego tor. Serwis ',
      link('CelesTrak'),
      ' publikuje te zestawy na podstawie obserwacji Sił Kosmicznych USA, a\u00a0my co sześć godzin pobieramy świeżą kopię.',
    ] as AboutPart[],
    loaded: (n: number, stamp: string): AboutPart[] =>
      n <= 0
        ? ['Ta strona nie wczytała żadnego obiektu z\u00a0kopii pobranej ', num(stamp), '.']
        : ['Ta strona wczytała ', num(count(n)), `\u00a0${objects(n)} z\u00a0kopii pobranej `, num(stamp), '.'],
    sgp4: 'Novus oblicza położenie każdego satelity za pomocą SGP4 dla ostatnich siedmiu dni, aby znaleźć przeloty nad twoim obszarem zainteresowania, a równolegle ocenia zagrożenie pożarowe, anomalie powodziowe GloFAS, stres cieplny Rothfusz, nasycenie spływem powierzchniowym i ciśnienie synoptyczne burz.',
    facts: {
      straightDown: {
        term: 'Prosto w dół',
        text: 'Satelity Sentinel-2 i\u00a0Landsat patrzą prosto w\u00a0dół na pas ziemi o\u00a0szerokości ok.\u00a0290\u00a0km (Sentinel-2) lub 185\u00a0km (Landsat). Musisz się w\u00a0nim znaleźć.',
      },
      tilting: {
        term: 'Wychylne kamery',
        text: 'Wiele satelitów komercyjnych może się wychylić o\u00a030–45\u00a0stopni. Jeśli twoje miejsce było w\u00a0zasięgu, nazywamy to „Satelita mógł spojrzeć”.',
      },
      daylight: {
        term: 'Światło dzienne',
        text: 'Zwykłe kamery potrzebują słońca. Przelot w\u00a0ciemności nigdy nie liczy się jako zdjęcie.',
      },
      radar: {
        term: 'Radar',
        text: 'Satelita Sentinel-1 nie potrzebuje słońca. Wysyła mikrofale i\u00a0rejestruje ich echo, dzięki czemu widzi przez chmury i\u00a0w\u00a0nocy, patrząc w\u00a0bok od śladu orbity. Jego obrazy też są publiczne, więc je pokazujemy, w\u00a0odcieniach szarości: nierówny teren i\u00a0budynki są jasne, spokojna woda ciemna.',
      },
      weather: {
        term: 'Satelity pogodowe',
        text: 'Kilka z\u00a0nich wisi nad równikiem i\u00a0co 10\u00a0minut obserwuje pół planety. Jeśli jesteś po ich stronie Ziemi, jesteś w\u00a0każdej klatce.',
      },
      observability: {
        term: 'Priorytet SAR przy zachmurzeniu',
        text: 'Gdy średnie zachmurzenie optyczne przekracza 40% (lub brak bezchmurnych zobrazowań optycznych), Novus nie formułuje twierdzeń na podstawie obrazu zasłoniętego chmurami i podnosi priorytet radaru SAR Sentinel-1 w odznace obserwowalności oraz pakiecie dowodowym.',
      },
      hazards: {
        term: 'Zweryfikowane podsumowania [E1..E7]',
        text: 'Każde podsumowanie sytuacyjne bezpośrednio łączy twierdzenia ze zweryfikowanymi po stronie serwera oznaczeniami dowodów ([E1]–[E7]), obejmującymi wyniki zagrożeń, pogodę przy powierzchni, jakość powietrza, pokrycie satelitarne, ogniska ciepła FIRMS, narażenie IPCC Tier-1 i przepływy rzeczne GloFAS.',
      },
    },
    archives:
      'Zobrazowania pochodzą z Microsoft Planetary Computer, Element 84 Earth Search, NASA GIBS i EUMETSAT Meteosat; usługi brzegowe (/api/analyze, /api/firms, /api/planetary, /api/insights) łączą bieżące dane o pogodzie, jakości powietrza, powodziach, cieple i globalnych zagrożeniach.',
    photoFacts: {
      touchUps: {
        term: 'Obróbka',
        text: 'Zdjęcia z\u00a0satelitów Sentinel-2 i\u00a0Landsat mają wyrównane barwy, są wygładzone i\u00a0lekko wyostrzone z\u00a0myślą o\u00a0twoim ekranie, jednakowo w\u00a0każdym miejscu zdjęcia. Niczego nie dodajemy ani nie usuwamy.',
      },
      whichWayUp: {
        term: 'Gdzie jest północ',
        text: 'Zdjęcia z\u00a0satelitów Sentinel-2 i\u00a0Landsat zachowują siatkę kartograficzną archiwum dla twojego miejsca, więc północ nie zawsze jest idealnie u\u00a0góry: może być odchylona o\u00a0kilka stopni. Gdy otworzysz zdjęcie, jego strzałka N pokaże, gdzie dokładnie jest północ.',
      },
    },
  },

  verdictMore: {
    imaged: 'Jeśli go pokazujemy, to jest prawdziwy obraz.',
    likely: 'Zdjęcie nie jest jeszcze publiczne albo odrzucono je z\u00a0powodu chmur.',
    could: 'Nie da się sprawdzić, czy tak było.',
    overhead: '',
  },

  accuracy: {
    positions: {
      term: 'Dokładne pozycje',
      text: 'Publiczne dane orbitalne mają dokładność ok.\u00a0kilometra i\u00a0każdego dnia trochę ją tracą. Czasy mogą się różnić o\u00a0kilka sekund.',
    },
    secret: {
      term: 'Tajne satelity',
      text: 'Niektóre z\u00a0najlepszych kamer na orbicie należą do wojska. Tu ich nie ma.',
    },
    clouds: {
      term: 'Chmury',
      text: 'Wiele przelotów optycznych rejestruje wyłącznie chmury. Novus sprawdza maski SCL/QA_PIXEL 64×64 nad obszarem docelowym i wstrzymuje analizę optyczną przy zachmurzeniu powyżej 40%.',
    },
    screening: {
      term: 'Zakres oceny zagrożeń',
      text: 'Indeksy zagrożeń mierzą otaczające warunki środowiskowe, a nie lokalne zabezpieczenia przeciwpowodziowe, przyczyny zapłonu ani kontrole techniczne. Szacunki narażenia zakładają jednolitą gęstość biomasy IPCC Tier-1 (150 tC/ha), a VIIRS 375 m wykrywa aktywne anomalie cieplne, nie dawne ślady pożarów.',
    },
    delays: { term: 'Opóźnienia', text: 'Dane pogody, GloFAS, FIRMS, USGS i EONET są stale aktualizowane, ale optyczne kafelki archiwalne mogą być publikowane od kilku godzin do dwóch dni później.' },
  },

  privacy: {
    where: { term: 'Gdzie to działa', text: 'Obliczenia orbit i renderowanie globu odbywają się w twojej przeglądarce; usługi brzegowe Novus (/api/analyze, /api/firms, /api/planetary, /api/insights) agregują otwarte dane o zagrożeniach i środowisku.' },
    kept: {
      term: 'Co przechowujemy',
      text: 'Przypięte obszary zainteresowania na liście obserwowanych zapisują wybraną etykietę miejsca, zaokrąglone współrzędne, promień i migawkowe wyniki w opcjonalnych procedurach RPC Supabase lub pamięci przeglądarki. Zbiorcze statystyki użycia obejmują tylko komórki o wielkości ok. 10 km i udostępnione widoki, bez adresów IP i plików cookie śledzących.',
    },
    others: {
      term: 'Kto jeszcze to widzi',
      text: 'Wbudowane fragmenty danych rozwiązują większość nazw miejsc offline; wyszukiwanie online korzysta z Open-Meteo, Photon lub Nominatim. Zobrazowania i dane o zagrożeniach pobierane są z Planetary Computer, Element 84, NASA (GIBS, FIRMS, EONET), USGS, EUMETSAT, Copernicus CDSE oraz, jeśli skonfigurowano, Gemini lub Earth Engine.',
    },
    links: {
      term: 'Linki do udostępniania',
      text: 'Powstają tylko wtedy, gdy coś udostępniasz. Każdy, kto ma link, widzi nazwę miejsca, punkt zaokrąglony do ok.\u00a01\u00a0km i\u00a0wybrany przez ciebie przelot.',
    },
  },

  credits: {
    madeBy: { who: 'Autor', text: (handle: string): AboutPart[] => ['', link(handle), ' w serwisie GitHub'] },
    support: { who: 'Wsparcie', text: [link('Pomóż utrzymać Novus za darmo :)')] as AboutPart[] },
    monitoring: {
      who: 'Zagrożenia i klimat',
      text: 'Pogoda i jakość powietrza Open-Meteo oraz powodzie Copernicus GloFAS; NASA FIRMS VIIRS NOAA-20/21; zagrożenia sejsmiczne USGS; NASA EONET.',
    },
    gibs: 'Obrazy z\u00a0usługi NASA GIBS, części systemu EOSDIS. GOES via NOAA i\u00a0CIRA, Himawari via JMA.',
    archives: {
      who: 'Archiwa',
      text: 'Microsoft Planetary Computer i\u00a0Element 84 Earth Search; kanał 15\u00a0m satelitów Landsat z\u00a0platformy Copernicus Data Space Ecosystem.',
    },
    orbits: { who: 'Orbity', text: 'Elementy orbitalne z\u00a0serwisu CelesTrak. SGP4 z\u00a0biblioteki satellite.js.' },
    placeNames: { who: 'Nazwy miejsc', text: 'Photon od komoot. Dane mapy © autorzy OpenStreetMap (ODbL).' },
    textures: { who: 'Tekstury Ziemi', text: 'Solar System Scope (CC BY 4.0), na podstawie map NASA Blue Marble i\u00a0Black Marble.' },
    type: {
      who: 'Kroje pisma',
      text: 'Instrument Sans i\u00a0Serif od studia Instrument, Martian Mono od studia Evil Martians (SIL OFL).',
    },
  },

  keys: {
    search: 'Szukaj miejsca',
    suggestions: 'Poruszaj się po podpowiedziach',
    choose: 'Wybierz',
    passes: 'Przechodź między przelotami',
    photos: 'Poprzednie / następne zdjęcie',
    expand: 'Powiększ zdjęcie',
    zoom: 'Przybliż lub oddal (po powiększeniu)',
    play: 'Odtwórz lub wstrzymaj powtórkę',
    back: 'Wróć lub zamknij',
    help: 'Ta strona',
  },
  keyNames: { enter: 'Enter', space: 'Spacja', esc: 'Esc' },

  builtBy: (handle: string): AboutPart[] => ['Autor: ', link(handle), ' w serwisie GitHub'],
  footerNote: 'Oparte na publicznych danych orbitalnych, obserwacjach Ziemi i telemetrii zagrożeń. Nie obsługujemy żadnego z tych sensorów.',
}
export default about
