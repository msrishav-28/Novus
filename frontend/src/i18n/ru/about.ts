/**
 * Russian copy for the About page (see docs/i18n/ru.md §3.9): every heading, paragraph, fact, credit and key.
 *
 * Why it reads this way: About is the owner's plain voice, so it talks to one person with ты and keeps the answers
 * short («Меня видно? Нет.»); the product is мы. No sentence has ты as the subject of a past tense or a short adjective
 * (the reader's gender is unknown, §1.4): «Если твоё место было в зоне досягаемости», «Нужно оказаться в этой
 * полосе», «выбранный пролёт». The privacy rows are translated exactly, promising nothing more or less than the
 * English. No em dashes, as in the owner's English: each sentence Russian would build noun — noun is rebuilt instead
 * («Автомобиль занимает один пиксель», «здания и неровная земля светлые»), and credits take a colon («Автор:»). The
 * catalog line splits into two sentences so the count changes only its
 * noun («1 объект · 2 объекта · 5 объектов»). Licence lines, product, agency and person's names stay as they are;
 * OpenStreetMap's credit takes the form OSM gives for Russian. The Type credit names the Cyrillic faces too, because a
 * ru reader sees Noto, not Instrument.
 */
import type en from '../en/about'
import type { AboutPart, LinkPart } from '../en/about'
import { fmt } from '@shared/i18n/format'
import { accent, num, type Part, type Rich } from '@shared/i18n/parts'

const f = fmt('ru')

const link = (...parts: Part[]): LinkPart => ({ link: parts })

/** A count as it is set: grouped («16 893»), a fraction kept (its plural form is `other`). */
const count = (n: number) => (Number.isInteger(n) ? f.int(n) : f.dec(n, 1))

const about: typeof en = {
  bar: 'О проекте',
  close: 'Закрыть',
  sectionsLabel: 'Разделы',
  title: [['Как это'], [accent('работает'), '.']] as Rich[],
  lede: 'Выбери область интереса в любой точке Земли по названию, координатам, ограничивающему прямоугольнику или GeoJSON. Novus объединяет оперативную телеметрию экологических угроз, геометрию пролётов спутников и общедоступные спутниковые снимки на основе открытых данных.',

  sections: {
    short: 'Коротко',
    method: 'Как Novus отслеживает область',
    // «статус», the usual UI word for a state label; «отметка» is a tick, a grade or a height mark.
    words: 'Что значат статусы',
    accuracy: 'Ограничения и точность',
    privacy: 'Приватность',
    credits: 'Благодарности',
    keys: 'Клавиатура',
  },

  short: {
    live: {
      term: 'Это в реальном времени?',
      text: 'Экологическая телеметрия обновляется непрерывно: погода и качество воздуха Open-Meteo, речной сток GloFAS, тепловые аномалии NASA FIRMS, землетрясения USGS и события NASA EONET. Оптические спутниковые снимки попадают в открытые архивы через несколько часов или пару дней после съёмки.',
    },
    seeMe: {
      term: 'Что можно различить на снимках?',
      text: 'Разрешение общедоступных оптических снимков Sentinel-2 — 10 м на пиксель, а Landsat и Sentinel-1 — 15–20 м, поэтому отдельных людей или автомобилей различить нельзя. Novus оценивает экологическую обстановку в областях радиусом 10, 25 или 50 км, а не ведёт наблюдение за людьми.',
    },
    every: {
      term: 'Какие спутники и сенсоры отслеживаются?',
      text: 'Около 400 общедоступных спутников наблюдения Земли, радиолокационных, метеорологических и пилотируемых аппаратов из CelesTrak, а также действующие тепловые сенсоры VIIRS на NOAA-20 и NOAA-21. Источники, выведенные из эксплуатации в 2026 году (MODIS Terra и VIIRS S-NPP), исключены; цели военных и частных съёмок не публикуются.',
    },
  },

  method: {
    orbits: [
      'У каждого объекта на орбите есть открытый набор чисел, который описывает его путь. ',
      link('CelesTrak'),
      ' публикует эти наборы по данным наблюдений Космических сил США, а мы берём свежую копию каждые шесть часов.',
    ] as AboutPart[],
    loaded: (n: number, stamp: string): AboutPart[] => [
      'Эта страница загрузила ',
      num(count(n)),
      `\u00a0${f.plural(n, { one: 'объект', few: 'объекта', many: 'объектов', other: 'объекта' })}. Каталог получен `,
      num(stamp),
      '.',
    ],
    sgp4: 'Novus рассчитывает движение каждого спутника по SGP4 за последние семь дней, чтобы находить пролёты над выбранной областью, и одновременно оценивает опасность пожаров, аномалии наводнений GloFAS, тепловой стресс Rothfusz, насыщение поверхностного стока и синоптическое давление штормов.',
    facts: {
      straightDown: {
        term: 'Строго вниз',
        text: 'Sentinel-2 и Landsat смотрят строго вниз на полосу земли шириной около 290\u00a0км у Sentinel-2 и 185\u00a0км у Landsat. Нужно оказаться в этой полосе.',
      },
      tilting: {
        term: 'Поворотные камеры',
        text: 'Многие коммерческие спутники могут отклоняться на 30–\u206045\u00a0градусов. Если твоё место было в зоне досягаемости, мы пишем «Могли смотреть сюда».',
      },
      daylight: {
        term: 'Дневной свет',
        text: 'Обычным камерам нужно солнце. Пролёт в темноте никогда не засчитывается как фото.',
      },
      radar: {
        term: 'Радар',
        text: 'Спутнику Sentinel-1 солнце не нужно. Он излучает микроволны и принимает отражённый сигнал, поэтому видит сквозь облака и ночью, глядя в сторону от своей трассы. Его снимки тоже публикуют, и мы их показываем в оттенках серого: здания и неровная земля светлые, спокойная вода тёмная.',
      },
      weather: {
        term: 'Метеоспутники',
        text: 'Несколько метеоспутников неподвижно висят над экватором и каждые 10\u00a0минут смотрят на полпланеты. Если ты на обращённой к ним стороне Земли, ты в каждом кадре.',
      },
      observability: {
        term: 'Приоритет SAR при облачности',
        text: 'Если средняя облачность превышает 40% (или нет ясных оптических снимков), Novus воздерживается от выводов по закрытым облаками данным и повышает приоритет радара SAR Sentinel-1 в индикаторе наблюдаемости и пакете свидетельств.',
      },
      hazards: {
        term: 'Проверенные сводки [E1..E7]',
        text: 'Каждая ситуационная сводка напрямую связывает утверждения с проверенными на сервере метками свидетельств ([E1]–[E7]): оценками угроз, погодой у поверхности, качеством воздуха, спутниковым покрытием, тепловыми аномалиями FIRMS, оценкой подверженности по IPCC Tier-1 и речным стоком GloFAS.',
      },
    },
    archives:
      'Снимки поступают из Microsoft Planetary Computer, Element 84 Earth Search, NASA GIBS и EUMETSAT Meteosat; пограничные API (/api/analyze, /api/firms, /api/planetary, /api/insights) объединяют оперативные данные о погоде, качестве воздуха, наводнениях, тепловых аномалиях и глобальных угрозах.',
    photoFacts: {
      touchUps: {
        term: 'Обработка',
        text: 'Фото Sentinel-2 и Landsat мы готовим для твоего экрана: выравниваем цвета, сглаживаем и слегка повышаем резкость, одинаково по всему снимку. Ничего не добавляем и не убираем.',
      },
      whichWayUp: {
        term: 'Где север',
        text: 'Фото Sentinel-2 и Landsat сохраняют собственную картографическую сетку архива для твоего места, поэтому направление на север может отклоняться от вертикали на несколько градусов. Открой фото, и его стрелка N покажет, где именно север.',
      },
    },
  },

  verdictMore: {
    imaged: 'Если мы его показываем, это настоящий снимок.',
    // After «Снимок не опубликован.»: «выложили», the casual word, so the verb is not said twice.
    likely: 'Либо его ещё не выложили, либо отбраковали из-за облаков.',
    could: 'Узнать, так ли было на самом деле, невозможно.',
    overhead: '',
  },

  accuracy: {
    positions: {
      term: 'Точные положения',
      text: 'Открытые данные об орбитах дают точность около километра, и с каждым днём погрешность понемногу растёт. Время может быть неточным на несколько секунд.',
    },
    secret: {
      term: 'Секретные спутники',
      text: 'Некоторые из лучших камер на орбите принадлежат военным. Здесь их нет.',
    },
    clouds: {
      term: 'Облака',
      text: 'Многие оптические пролёты дают только облачные снимки. Novus проверяет маски SCL/QA_PIXEL размером 64×64 над целевой областью и прекращает оптическую оценку при облачности выше 40%.',
    },
    screening: {
      term: 'Область оценки угроз',
      text: 'Индексы угроз измеряют окружающую экологическую опасность, а не местную защиту от наводнений, причины возгорания или инженерные проверки. Оценки подверженности используют равномерную плотность биомассы IPCC Tier-1 (150 тC/га), а VIIRS с разрешением 375 м обнаруживает активные тепловые аномалии, а не следы остывших пожаров.',
    },
    delays: { term: 'Задержки', text: 'Данные погоды, GloFAS, FIRMS, USGS и EONET обновляются непрерывно, но публикация оптических архивных тайлов может занимать от нескольких часов до двух дней.' },
  },

  privacy: {
    where: { term: 'Где это работает', text: 'Расчёты орбит и отрисовка глобуса выполняются в твоём браузере; пограничные маршруты Novus (/api/analyze, /api/firms, /api/planetary, /api/insights) собирают открытые данные об угрозах и окружающей среде.' },
    kept: {
      term: 'Что мы храним',
      text: 'Закреплённые области в списке наблюдения хранят выбранную подпись места, округлённые координаты, радиус и моментальные оценки в необязательных RPC Supabase или в хранилище браузера. Сводная статистика использования учитывает только ячейки примерно по 10 км и общие просмотры, без IP-адресов и отслеживающих cookie.',
    },
    others: {
      term: 'Кто ещё это видит',
      text: 'Встроенные наборы данных позволяют находить большинство названий мест офлайн; онлайн-поиск обращается к Open-Meteo, Photon или Nominatim. Снимки и данные об угрозах поступают из Planetary Computer, Element 84, NASA (GIBS, FIRMS, EONET), USGS, EUMETSAT, Copernicus CDSE и, если настроены, Gemini или Earth Engine.',
    },
    links: {
      term: 'Ссылки',
      text: 'Создаются, только когда ты чем-то делишься. Любой, у кого есть ссылка, видит название места, точку, округлённую примерно до 1\u00a0км, и выбранный пролёт.',
    },
  },

  credits: {
    madeBy: { who: 'Автор', text: (handle: string): AboutPart[] => ['', link(handle), ' на GitHub'] },
    support: { who: 'Поддержать', text: [link('Помогите Novus остаться бесплатным :)')] as AboutPart[] },
    monitoring: {
      who: 'Угрозы и климат',
      text: 'Погода и качество воздуха Open-Meteo, наводнения Copernicus GloFAS; NASA FIRMS VIIRS NOAA-20/21; сейсмические угрозы USGS; NASA EONET.',
    },
    gibs: 'Снимки из NASA GIBS, части EOSDIS. GOES через NOAA и CIRA, Himawari через JMA.',
    archives: {
      who: 'Архивы',
      text: 'Microsoft Planetary Computer и Element 84 Earth Search; 15-метровый канал Landsat из Copernicus Data Space Ecosystem.',
    },
    orbits: { who: 'Орбиты', text: 'Наборы элементов от CelesTrak. SGP4 из библиотеки satellite.js.' },
    placeNames: { who: 'Названия мест', text: 'Photon от komoot. Данные карты © участники OpenStreetMap (ODbL).' },
    textures: { who: 'Текстуры Земли', text: 'Solar System Scope (CC BY 4.0), на основе NASA Blue Marble и Black Marble.' },
    type: {
      who: 'Шрифты',
      text: 'Instrument Sans и Serif от Instrument, Martian Mono от Evil Martians, Noto Sans и Noto Serif Display от Google для кириллицы (SIL OFL).',
    },
  },

  keys: {
    search: 'Найти место',
    suggestions: 'Перемещаться по подсказкам',
    choose: 'Выбрать',
    passes: 'Листать пролёты',
    photos: 'Предыдущий / следующий снимок',
    expand: 'Развернуть снимок',
    zoom: 'Масштаб (в развёрнутом виде)',
    play: 'Запустить или остановить повтор',
    back: 'Назад или закрыть',
    help: 'Эта страница',
  },
  keyNames: { enter: 'Enter', space: 'Пробел', esc: 'Esc' },

  builtBy: (handle: string): AboutPart[] => ['Автор: ', link(handle), ' на GitHub'],
  footerNote: 'Создано на основе открытых орбитальных данных, наблюдений Земли и телеметрии угроз. Мы не управляем ни одним из этих сенсоров.',
}
export default about
