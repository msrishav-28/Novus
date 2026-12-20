/**
 * Ukrainian copy for the About page (see docs/i18n/uk.md §3.9): every heading, paragraph, fact, credit and key.
 *
 * Why it reads this way: About is the owner's plain voice, so it talks to one person with ти and keeps the answers
 * short («Мене видно? Ні.»); the product is ми. No sentence has ти as the subject of a past tense (the reader's gender
 * is unknown, §1.4): «Якщо твоє місце було в досяжності», «вибраний проліт». The privacy rows are translated exactly,
 * promising nothing more or less than the English. The em dash appears only where Ukrainian grammar needs it for a
 * missing link verb («Автомобіль — це один піксель»), with an NBSP before it. The catalog line splits into two
 * sentences so the count changes only its noun («1 об’єкт · 2 об’єкти · 5 об’єктів») and nothing has to agree with it.
 * Licence lines, product, agency and person's names stay as they are; OpenStreetMap's credit takes the form OSM
 * gives for Ukrainian. The Type credit names the Cyrillic faces too, because a uk reader sees Noto, not Instrument.
 */
import type en from '../en/about'
import type { AboutPart, LinkPart } from '../en/about'
import { fmt } from '@shared/i18n/format'
import { accent, num, type Part, type Rich } from '@shared/i18n/parts'

const f = fmt('uk')

const link = (...parts: Part[]): LinkPart => ({ link: parts })

/** A count as it is set: grouped («16 893»), a fraction kept (its plural form is `other`). */
const count = (n: number) => (Number.isInteger(n) ? f.int(n) : f.dec(n, 1))

const about: typeof en = {
  bar: 'Про проєкт',
  close: 'Закрити',
  sectionsLabel: 'Розділи',
  title: [['Як це'], [accent('працює'), '.']] as Rich[],
  lede: 'Обери будь-яку цікаву ділянку на Землі за назвою, координатами, обмежувальним прямокутником або GeoJSON. Novus поєднує актуальну телеметрію екологічних загроз, геометрію супутникових прольотів і загальнодоступні супутникові знімки на основі відкритих даних.',

  sections: {
    short: 'Коротко',
    method: 'Як Novus відстежує ділянку',
    words: 'Що означають позначки',
    accuracy: 'Обмеження й точність',
    privacy: 'Приватність',
    credits: 'Подяки',
    keys: 'Клавіатура',
  },

  short: {
    live: {
      term: 'Це в реальному часі?',
      text: 'Екологічна телеметрія оновлюється безперервно: погода й якість повітря Open-Meteo, річковий стік GloFAS, осередки тепла NASA FIRMS, землетруси USGS і події NASA EONET. Оптичні супутникові знімки з’являються у відкритих архівах за кілька годин або днів після зйомки.',
    },
    seeMe: {
      term: 'Які деталі можна розрізнити на знімках?',
      text: 'Роздільна здатність загальнодоступних оптичних знімків Sentinel-2 становить 10 м на піксель, а Landsat і Sentinel-1 — 15–20 м, тож окремих людей чи транспортні засоби розрізнити неможливо. Novus перевіряє екологічні умови на ділянках радіусом 10, 25 або 50 км, а не стежить за людьми.',
    },
    every: {
      term: 'Які супутники й сенсори відстежуються?',
      text: 'Близько 400 загальнодоступних супутників спостереження, радарних, метеорологічних і пілотованих апаратів із CelesTrak, а також активні теплові сенсори VIIRS на NOAA-20 і NOAA-21. Джерела, виведені з експлуатації у 2026 році (MODIS Terra та VIIRS S-NPP), не враховуються; цілі військових і приватних зйомок не є публічними.',
    },
  },

  method: {
    orbits: [
      'Для кожного об’єкта на орбіті є відкритий набір чисел, що описує його шлях. ',
      link('CelesTrak'),
      ' публікує ці набори за даними спостережень Космічних сил США, а ми беремо свіжу копію кожні шість годин.',
    ] as AboutPart[],
    loaded: (n: number, stamp: string): AboutPart[] => [
      'Ця сторінка завантажила ',
      num(count(n)),
      `\u00a0${f.plural(n, { one: 'об’єкт', few: 'об’єкти', many: 'об’єктів', other: 'об’єкта' })}. Каталог отримано `,
      num(stamp),
      '.',
    ],
    sgp4: 'Novus розраховує рух кожного супутника за допомогою SGP4 за останні сім днів, щоб знаходити прольоти над обраною ділянкою, і паралельно оцінює небезпеку пожеж, аномалії повеней GloFAS, тепловий стрес Rothfusz, насичення поверхневого стоку та синоптичний тиск штормів.',
    facts: {
      straightDown: {
        term: 'Прямо вниз',
        text: 'Sentinel-2 та Landsat дивляться прямо вниз на смугу землі: у Sentinel-2 вона завширшки близько 290\u00a0км, у Landsat\u00a0— 185\u00a0км. Ти маєш бути в цій смузі.',
      },
      tilting: {
        term: 'Поворотні камери',
        text: 'Багато комерційних супутників можуть нахилятися на 30–\u206045\u00a0градусів. Якщо твоє місце було в досяжності, ми пишемо «Могли дивитися сюди».',
      },
      daylight: {
        term: 'Денне світло',
        text: 'Звичайним камерам потрібне сонце. Проліт у темряві ніколи не вважається фото.',
      },
      radar: {
        term: 'Радар',
        text: 'Супутнику Sentinel-1 сонце не потрібне. Він випромінює мікрохвилі й записує відлуння, тож бачить крізь хмари й уночі, дивлячись убік від своєї траси. Його знімки теж публікують, тому ми їх показуємо у відтінках сірого: світле\u00a0— це нерівна земля й будівлі, темне\u00a0— спокійна вода.',
      },
      weather: {
        term: 'Метеосупутники',
        text: 'Кілька висять над екватором і кожні 10\u00a0хвилин дивляться на пів планети. Якщо ти на їхньому боці Землі, ти в кожному кадрі.',
      },
      observability: {
        term: 'Пріоритет SAR за хмарності',
        text: 'Коли середня хмарність на оптичних знімках перевищує 40% (або немає ясних оптичних знімків), Novus утримується від висновків за зображеннями, закритими хмарами, і підвищує пріоритет радара SAR Sentinel-1 у позначці спостережуваності та пакеті доказів.',
      },
      hazards: {
        term: 'Перевірені зведення [E1..E7]',
        text: 'Кожне ситуаційне зведення безпосередньо пов’язує твердження з перевіреними на сервері позначками доказів ([E1]–[E7]), що охоплюють оцінки загроз, погоду біля поверхні, якість повітря, супутникове покриття, осередки тепла FIRMS, оцінку вразливості IPCC Tier-1 і річковий стік GloFAS.',
      },
    },
    archives:
      'Знімки надходять із Microsoft Planetary Computer, Element 84 Earth Search, NASA GIBS і EUMETSAT Meteosat; edge-маршрути (/api/analyze, /api/firms, /api/planetary, /api/insights) об’єднують актуальні потоки погоди, якості повітря, повеней, тепла та глобальних загроз.',
    photoFacts: {
      touchUps: {
        term: 'Обробка',
        text: 'Для твого екрана ми вирівнюємо кольори фото Sentinel-2 та Landsat, згладжуємо зображення й трохи підвищуємо різкість, однаково по всьому знімку. Нічого не додаємо й не прибираємо.',
      },
      whichWayUp: {
        term: 'Де північ',
        text: 'Фото Sentinel-2 та Landsat зберігають власну картографічну сітку архіву для твого місця, тож північ може відхилятися від напрямку вгору на кілька градусів. Коли відкриєш фото, його стрілка N покаже, де саме північ.',
      },
    },
  },

  verdictMore: {
    imaged: 'Якщо ми його показуємо, це справжній знімок.',
    likely: 'Можливо, він ще не вийшов або його відкинули через хмари.',
    could: 'Дізнатися, чи так було насправді, неможливо.',
    overhead: '',
  },

  accuracy: {
    positions: {
      term: 'Точні положення',
      text: 'Відкриті дані про орбіти мають точність близько кілометра й щодня трохи втрачають її. Час може відхилятися на кілька секунд.',
    },
    secret: {
      term: 'Секретні супутники',
      text: 'Деякі з найкращих камер на орбіті належать військовим. Тут їх немає.',
    },
    clouds: {
      term: 'Хмари',
      text: 'Багато оптичних прольотів фіксують лише хмари. Novus перевіряє маски SCL/QA_PIXEL розміром 64×64 над цільовою ділянкою та припиняє оптичну оцінку, якщо хмарність перевищує 40%.',
    },
    screening: {
      term: 'Обсяг оцінювання загроз',
      text: 'Індекси загроз вимірюють навколишню екологічну небезпеку, а не місцевий захист від повеней, причини займання чи інженерні перевірки. Оцінки вразливості спираються на рівномірну щільність біомаси IPCC Tier-1 (150 тC/га), а VIIRS із роздільністю 375 м виявляє активні теплові аномалії, а не сліди згаслих пожеж.',
    },
    delays: { term: 'Затримки', text: 'Потоки погоди, GloFAS, FIRMS, USGS і EONET оновлюються безперервно, але публікація оптичних архівних тайлів може тривати від кількох годин до двох днів.' },
  },

  privacy: {
    where: { term: 'Де це працює', text: 'Розрахунки орбіт і відтворення глобуса виконуються у твоєму браузері; edge-маршрути Novus (/api/analyze, /api/firms, /api/planetary, /api/insights) агрегують відкриті потоки даних про загрози й довкілля.' },
    kept: {
      term: 'Що ми зберігаємо',
      text: 'Закріплені ділянки списку спостереження зберігають вибрану назву місця, округлені координати, радіус і поточні оцінки в необов’язкових RPC Supabase або у сховищі браузера. Зведена статистика використання враховує лише комірки розміром близько 10 км і поширені перегляди, без IP-адрес і файлів cookie для відстеження.',
    },
    others: {
      term: 'Хто ще це бачить',
      text: 'Вбудовані набори даних дають змогу знаходити більшість назв місць офлайн; онлайн-пошук звертається до Open-Meteo, Photon або Nominatim. Знімки й потоки загроз надходять із Planetary Computer, Element 84, NASA (GIBS, FIRMS, EONET), USGS, EUMETSAT, Copernicus CDSE та, якщо налаштовано, Gemini або Earth Engine.',
    },
    links: {
      term: 'Посилання для поширення',
      text: 'Створюються, лише коли ти чимось ділишся. Кожен, у кого є посилання, бачить назву місця, координати з точністю близько 1\u00a0км і вибраний проліт.',
    },
  },

  credits: {
    madeBy: { who: 'Автор', text: (handle: string): AboutPart[] => ['', link(handle), ' на GitHub'] },
    support: { who: 'Підтримати', text: [link('Допоможіть Novus лишатися безплатним :)')] as AboutPart[] },
    monitoring: {
      who: 'Загрози й клімат',
      text: 'Погода та якість повітря Open-Meteo, повені Copernicus GloFAS; NASA FIRMS VIIRS NOAA-20/21; сейсмічні загрози USGS; NASA EONET.',
    },
    gibs: 'Знімки з NASA GIBS, частини EOSDIS. GOES\u00a0— через NOAA та CIRA, Himawari\u00a0— через JMA.',
    archives: {
      who: 'Архіви',
      text: 'Microsoft Planetary Computer та Element 84 Earth Search; 15-метровий канал Landsat\u00a0— з Copernicus Data Space Ecosystem.',
    },
    orbits: { who: 'Орбіти', text: 'Набори елементів від CelesTrak. SGP4 з бібліотеки satellite.js.' },
    placeNames: { who: 'Назви місць', text: 'Photon від komoot. Дані карти © учасники OpenStreetMap (ODbL).' },
    textures: { who: 'Текстури Землі', text: 'Solar System Scope (CC BY 4.0), на основі NASA Blue Marble та Black Marble.' },
    type: {
      who: 'Шрифти',
      text: 'Instrument Sans та Serif від Instrument, Martian Mono від Evil Martians, Noto Sans і Noto Serif Display від Google для кирилиці (SIL OFL).',
    },
  },

  keys: {
    search: 'Знайти місце',
    suggestions: 'Перейти між підказками',
    choose: 'Вибрати',
    passes: 'Гортати прольоти',
    photos: 'Попередній / наступний знімок',
    expand: 'Розгорнути знімок',
    zoom: 'Масштабувати (коли розгорнуто)',
    play: 'Відтворити або призупинити повтор',
    back: 'Назад або закрити',
    help: 'Ця сторінка',
  },
  keyNames: { enter: 'Enter', space: 'Пробіл', esc: 'Esc' },

  builtBy: (handle: string): AboutPart[] => ['Автор\u00a0— ', link(handle), ' на GitHub'],
  footerNote: 'Створено на основі відкритих орбітальних даних, спостережень Землі й телеметрії загроз. Ми не керуємо жодним із цих сенсорів.',
}
export default about
