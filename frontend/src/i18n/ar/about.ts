/**
 * Arabic copy for the About page («كيف يعمل», src/ui/pages/AboutPage.tsx; see src/i18n/en/about.ts for where each
 * line shows, and docs/i18n/ar.md §3.7 "`about`", which gives nearly every line here word for word, and §3.6 for the
 * verdicts' longer word).
 *
 * Why it reads this way:
 *  - The owner's copy, said plainly in Modern Standard Arabic and declarative throughout (ar.md §1.1). The reader is
 *    addressed only through forms spelled alike for a man and a woman, never vocalised: the suffix ـك («متصفحك»،
 *    «بقعتك»، «مكانك»، «شاشتك») and «أنت» with a prepositional predicate («فأنت في كل إطار»). The visitor's own
 *    questions are first person («أن يراني»), and the product's "we" is a first-person plural verb («نحسب»، «نبحث»،
 *    «نحتفظ»). The lede's imperative "Pick a spot" becomes the topic «أي بقعة على الأرض:», and the English
 *    second-person verbs become nouns («كل صورة هنا»، «والمرور المختار»), §1.2.
 *  - Named things are never bare subjects (§5.2, §5.3): «القمر الصناعي Sentinel-1»، «موقع CelesTrak»، «مكتبة
 *    satellite.js»; missions take «أقمار» («أقمار Sentinel-2 وLandsat»). Prose spells metres with agreement («10 أمتار»)
 *    and keeps «كم» as the symbol; every number is tied to its unit or noun by a no-break space.
 *  - `loaded` writes all six plural forms of «جسم», with one and two as words and the fetch clause agreeing with them
 *    («جسمًا واحدًا، جُلب»، «جسمين، جُلبا»، «16,893 جسمًا، جُلبت»); zero says no object was loaded and dates the copy.
 *  - The maker's handle and the fetch stamp are isolated (LRI…PDI, DOM-only text, §6.2.7). The page's number span has
 *    no `data-num`, so nothing else isolates them. In a right-to-left line the handle's «@» would otherwise be drawn
 *    after the name («msrishav-28@»), and «msrishav-28، @msrishav-28» would run together as one left-to-right run. After an
 *    Arabic word the stamp's digits become Arabic numbers that its hyphens split: «03:34Z 08-11-2026».
 *  - Marks are only those §6.6 allows: the passive damma and the guide's shaddas («تُنعّم»، «تُحمّل»), no fatha.
 *  - Credits keep every product, agency, licence and person's name in Latin letters, quote OpenStreetMap's
 *    attribution as given (§8), and name the Arabic faces this page is set in, so the type credit says what is on
 *    screen. Key caps: «Enter»، «مسافة»، «Esc» (§3.7).
 */
import type en from '../en/about'
import type { AboutPart, LinkPart } from '../en/about'
import { fmt } from '@shared/i18n/format'
import { accent, num, type Part, type Rich } from '@shared/i18n/parts'
import { whole } from '../bidi'

const f = fmt('ar')
const nb = '\u00a0'

const link = (...parts: Part[]): LinkPart => ({ link: parts })
/** The maker's handle as the link's text, kept left to right inside the right-to-left line (§6.2.7) */
const handleLink = (handle: string): LinkPart => link(`\u2066${handle}\u2069`)

/**
 * "This page loaded N objects, fetched STAMP." The count's six forms (ar.md §5.4): one and two are words, the clause
 * after them agrees («جُلب» / «جُلبا»), and a plural of things takes the feminine singular («جُلبت»). The stamp is one
 * LRI…PDI island, so it reads «2026-11-08 03:34Z» as it does in the HUD.
 */
const loaded = (count: number, stamp: string): AboutPart[] => {
  const n = Math.round(count)
  const at = num(`\u2066${whole(stamp)}\u2069`)
  return f.plural(n, {
    zero: ['لم تحمّل هذه الصفحة أي جسم. جُلبت النسخة في ', at, '.'],
    one: ['حمّلت هذه الصفحة جسمًا واحدًا، جُلب في ', at, '.'],
    two: ['حمّلت هذه الصفحة جسمين، جُلبا في ', at, '.'],
    few: ['حمّلت هذه الصفحة ', num(f.int(n)), `${nb}أجسام، جُلبت في `, at, '.'],
    many: ['حمّلت هذه الصفحة ', num(f.int(n)), `${nb}جسمًا، جُلبت في `, at, '.'],
    other: ['حمّلت هذه الصفحة ', num(f.int(n)), `${nb}جسم، جُلبت في `, at, '.'],
  })
}

const about: typeof en = {
  bar: 'حول',
  close: 'إغلاق',
  sectionsLabel: 'الأقسام',
  /** «هكذا / *يعمل*.» (§3.7): the accent on the verb, the full stop outside it */
  title: [['هكذا'], [accent('يعمل'), '.']] as Rich[],
  lede: 'اختر منطقة اهتمام في أي مكان على الأرض باسمها أو إحداثياتها أو مستطيل حدودها أو ببيانات GeoJSON. يجمع Novus بيانات بيئية مباشرة لعدة أخطار، ومسارات مرور الأقمار، وصورًا فضائية متاحة للعموم، وكلها من بيانات عامة.',

  sections: {
    short: 'باختصار',
    method: 'كيف يراقب Novus منطقة الاهتمام',
    words: 'معنى التسميات',
    accuracy: 'الحدود والدقة',
    privacy: 'الخصوصية',
    credits: 'المصادر',
    keys: 'لوحة المفاتيح',
  },

  short: {
    live: {
      term: 'ما الذي يتجدد مباشرة؟',
      text: 'تتجدد البيانات البيئية باستمرار: الطقس وجودة الهواء وتصريف الأنهار من Open-Meteo وGloFAS، والبؤر الحرارية من NASA FIRMS، والزلازل من USGS، وأحداث NASA EONET. أما مشاهد الأقمار البصرية فتصل إلى الأرشيفات العامة بعد ساعات إلى يومين من التقاطها.',
    },
    /** The reassurance keeps its number and its flatness (§8): no «اطمئن» */
    seeMe: {
      term: 'ما الذي تستطيع الصور تمييزه؟',
      text: `دقة صور Sentinel-2 البصرية العامة 10${nb}أمتار للبكسل، ودقة Landsat وSentinel-1 بين 15 و20${nb}مترًا. لذلك لا يمكن تمييز الأشخاص أو المركبات. يفحص Novus مناطق اهتمام بأقطار 10 أو 25 أو 50${nb}كم بحثًا عن الظروف البيئية، لا للمراقبة.`,
    },
    /** «أقمار التجسس» is the owner's category word, here only (§8) */
    every: {
      term: 'ما المستشعرات والأقمار التي يتتبعها؟',
      text: 'نحو 400 قمر تصوير ورادار وطقس ومركبة مأهولة متاح للعموم من CelesTrak، إضافة إلى مستشعري VIIRS الحراريين النشطين NOAA-20 وNOAA-21. لا ندرج بيانات 2026 المتوقفة (MODIS Terra وVIIRS S-NPP)، كما أن أهداف التوجيه العسكرية أو الخاصة غير متاحة للعموم.',
    },
  },

  method: {
    /** The link stays on CelesTrak's name, after its head noun «موقع» (§5.3) */
    orbits: [
      'لكل جسم في المدار مجموعة أرقام عامة تصف مساره. ينشرها موقع ',
      link('CelesTrak'),
      ' من بيانات تتبّع قوة الفضاء الأمريكية، ونجلب نسخة جديدة كل ست ساعات.',
    ] as AboutPart[],
    loaded,
    sgp4: 'يحسب Novus مسار كل قمر صناعي بنموذج SGP4 على مدى الأيام السبعة الماضية لتحديد مرات المرور فوق منطقة اهتمامك، وفي الوقت نفسه يقيّم خطر حرائق الغابات، وشذوذ الفيضانات في GloFAS، والإجهاد الحراري وفق Rothfusz، وتشبع الجريان السطحي، وضغط العواصف واسعة النطاق.',
    facts: {
      straightDown: {
        term: 'عموديًا إلى الأسفل',
        text: `تنظر أقمار Sentinel-2 وLandsat عموديًا إلى الأسفل نحو شريط من الأرض، عرضه نحو 290${nb}كم في Sentinel-2 و185${nb}كم في Landsat. يجب أن تقع منطقة الاهتمام داخل هذا الشريط.`,
      },
      /** Quotes the could verdict's title as the results show it, in « » (§3.6) */
      tilting: {
        term: 'الكاميرات المائلة',
        text: `يمكن للمستشعرات البصرية التجارية أن تنحرف من مسارها بزاوية 30 إلى 45${nb}درجة. إذا كانت منطقة ما في متناولها، يضع Novus على المرور علامة «كان يمكن أن يوجّه إلى هنا».`,
      },
      daylight: { term: 'ضوء الشمس', text: 'تحتاج الكاميرات البصرية إلى ضوء الشمس. مرور الليل لا ينتج صورة مرئية أبدًا.' },
      radar: {
        term: 'الرادار',
        text: 'يحمل Sentinel-1 رادارًا بفتحة اصطناعية يعمل بالنطاق C، يرسل موجات ميكروية ويسجل تشتتها العكسي عبر السحب وفي الظلام. تظهر التضاريس الوعرة والمنشآت ساطعة، والمياه الهادئة داكنة.',
      },
      weather: {
        term: 'أقمار الطقس',
        text: 'تستقر مصورات الأقمار الثابتة فوق خط الاستواء وتمسح نصف الكرة كل 10 إلى 30 دقيقة. وتبقى منطقة الاهتمام ضمن تغطية الطقس المستمرة عندما يتجاوز ارتفاعها عن الأفق 5 درجات.',
      },
      observability: {
        term: 'أولوية رادار SAR عند حجب السحب',
        text: 'عندما يتجاوز متوسط الغطاء السحابي البصري 40٪ (أو لا توجد مشاهد بصرية صافية)، يمتنع Novus عن إطلاق استنتاجات تحجبها السحب، ويرفع أولوية رادار Sentinel-1 SAR في شارة قابلية الرصد وحزمة الأدلة.',
      },
      hazards: {
        term: 'ملخصات موثقة [E1..E7]',
        text: 'يربط كل ملخص للحالة الادعاءات مباشرة بشارات أدلة تحقّق منها الخادم ([E1] إلى [E7])، وتشمل درجات الأخطار والطقس السطحي وجودة الهواء والتغطية المدارية والبؤر الحرارية من FIRMS والتعرّض وفق المستوى الأول من IPCC وتصريف الأنهار من GloFAS.',
      },
    },
    archives:
      'تأتي الصور من Microsoft Planetary Computer وElement 84 Earth Search وNASA GIBS وEUMETSAT Meteosat. وتدمج نقاط النهاية (/api/analyze و/api/firms و/api/planetary و/api/insights) بيانات الطقس وجودة الهواء والفيضانات والحرارة والأخطار العالمية المباشرة.',
    photoFacts: {
      touchUps: {
        term: 'المعالجة',
        text: 'تُوازن ألوان مشاهد Sentinel-2 وLandsat وتُنعّم وتُشحذ قليلًا للعرض، بالطريقة نفسها على امتداد كل بلاطة. لا يُضاف شيء ولا يُحذف.',
      },
      /** The photo viewer's north arrow is labelled N on the Arabic page too */
      whichWayUp: {
        term: 'أين الشمال',
        text: 'تحافظ مقتطفات Sentinel-2 وLandsat على شبكة UTM الخرائطية للأرشيف في الموقع، لذا قد يميل الشمال بضع درجات عن العمودي. يشير سهم N إلى الشمال الحقيقي.',
      },
    },
  },

  /** The next sentence after each verdict's definition (§3.6); «ـها» and «كانت» refer back to its image or camera */
  verdictMore: {
    imaged: 'إن عرضناها، فهي الصورة الحقيقية.',
    likely: 'الصورة لم تُنشر بعد، أو استُبعدت بسبب السحب.',
    could: 'لا سبيل إلى معرفة ما إذا كانت قد نظرت حقًا.',
    overhead: '',
  },

  accuracy: {
    positions: {
      term: 'دقة المواقع',
      text: 'تبلغ دقة عناصر المدار العامة نحو كيلومتر، وتنحرف قليلًا كل يوم، لذا قد تتغير أوقات المرور المتوقعة بضع ثوانٍ.',
    },
    secret: { term: 'الأصول الخاصة والعسكرية', text: 'لا تظهر مهام التصوير التجارية عالية الدقة والمركبات الفضائية المصنفة في الأرشيفات المفتوحة.' },
    clouds: {
      term: 'السحب',
      text: 'تلتقط مرات مرور بصرية كثيرة السحب وحدها. يفحص Novus أقنعة SCL/QA_PIXEL بحجم 64×64 فوق الهدف، ويمتنع عن الاستنتاجات البصرية عندما يتجاوز الغطاء السحابي 40٪.',
    },
    screening: {
      term: 'نطاق فحص الأخطار',
      text: 'تقيس مؤشرات الأخطار الخطر البيئي المحيط، لا دفاعات الفيضانات المحلية أو مسببات الاشتعال أو الفحوص الهندسية. تستخدم تقديرات التعرّض كثافة كتلة حيوية موحدة من المستوى الأول لدى IPCC (150 طن كربون/هكتار)، ويكشف VIIRS بدقة 375 مترًا الشذوذ الحراري النشط لا آثار الحريق الباردة.',
    },
    delays: { term: 'التأخير', text: 'تتجدد بيانات الطقس وGloFAS وFIRMS وUSGS وEONET باستمرار، لكن قد يستغرق نشر صور الأرشيف البصرية من ساعات إلى يومين.' },
  },

  /** Exactly the English, no more and no less (§8): "a ~10 km area" is a width, «عرضها نحو 10 كم» */
  privacy: {
    where: { term: 'أين تعمل الخدمة', text: 'تُجرى حسابات المدارات ورسم الكرة الأرضية في متصفحك، وتجمع نقاط Novus الطرفية (/api/analyze و/api/firms و/api/planetary و/api/insights) بيانات الأخطار والبيئة المفتوحة.' },
    kept: {
      term: 'ما نحتفظ به',
      text: `تخزّن مناطق الاهتمام المثبتة في قائمة المتابعة اسم المكان الذي اخترته والإحداثيات المقربة ونصف القطر ودرجات اللقطة عبر استدعاءات Supabase الاختيارية أو تخزين المتصفح. لا تحصي إحصاءات الاستخدام المجمعة سوى خلايا تقارب 10${nb}كم والمشاهدات المشتركة، من دون عناوين IP أو ملفات تتبع.`,
    },
    others: {
      term: 'من يطّلع عليها أيضًا',
      text: 'تحلّ الشظايا المدمجة معظم أسماء الأماكن دون اتصال؛ أما عمليات البحث عبر الإنترنت فتستعلم Open-Meteo أو Photon أو Nominatim. تتصل مصادر الصور والأخطار بـ Planetary Computer وElement 84 وNASA (GIBS وFIRMS وEONET) وUSGS وEUMETSAT وCopernicus CDSE، وبـ Gemini أو Earth Engine اختياريًا عند تهيئتهما.',
    },
    links: {
      term: 'روابط المشاركة',
      text: `لا تُنشأ إلا عند مشاركة موجز أو مرور. يرى كل من لديه الرابط اسم المكان والإحداثيات المقربة إلى نحو 1${nb}كم والمرور أو الملخص الذي تمت مشاركته.`,
    },
  },

  /** Every product, agency, licence and person's name as it is; the attribution quoted as given (§8) */
  credits: {
    madeBy: { who: 'من صنع', text: (handle: string): AboutPart[] => ['msrishav-28، ', handleLink(handle), ' على X'] },
    support: { who: 'الدعم', text: [link('ساعد في إبقاء Novus مجانيًا :)')] as AboutPart[] },
    monitoring: {
      who: 'الأخطار والمناخ',
      text: 'الطقس وجودة الهواء من Open-Meteo، وفيضانات Copernicus GloFAS؛ وNASA FIRMS VIIRS من NOAA-20/21؛ وأخطار الزلازل من USGS؛ وأحداث NASA EONET.',
    },
    gibs: 'الصور من خدمة GIBS التابعة لناسا، ضمن EOSDIS. صور GOES عبر NOAA وCIRA، وHimawari عبر JMA.',
    archives: {
      who: 'الأرشيفات',
      text: `Microsoft Planetary Computer وElement 84 Earth Search؛ وحزمة Landsat بدقة 15${nb}مترًا من Copernicus Data Space Ecosystem.`,
    },
    orbits: { who: 'المدارات', text: 'العناصر المدارية من CelesTrak. نموذج SGP4 من مكتبة satellite.js.' },
    placeNames: { who: 'أسماء الأماكن', text: 'خدمة Photon من komoot. بيانات الخرائط: © OpenStreetMap contributors (ODbL).' },
    textures: { who: 'خرائط الأرض', text: 'Solar System Scope (CC BY 4.0)، من صور NASA Blue Marble وBlack Marble.' },
    /** Names the Arabic faces this page is set in too, so the credit says what is on screen */
    type: {
      who: 'الخطوط',
      text: 'Instrument Sans وSerif من Instrument، وMartian Mono من Evil Martians، وNoto Sans Arabic وAmiri للعربية (SIL OFL).',
    },
  },

  /** Masdars, as every Arabic interface action is named (§1.1); the viewer's own words («تكبير الصورة»، «إعادة العرض») */
  keys: {
    search: 'البحث عن مكان',
    suggestions: 'التنقل بين الاقتراحات',
    choose: 'اختيار',
    passes: 'التنقل بين مرات المرور',
    photos: 'الصورة السابقة / التالية',
    expand: 'تكبير الصورة',
    zoom: 'التكبير والتصغير (عند فتح الصورة)',
    play: 'تشغيل إعادة العرض أو إيقافها',
    back: 'رجوع أو إغلاق',
    help: 'هذه الصفحة',
  },
  /** Arabic keyboards print Enter and Esc in Latin letters; the space bar is «مسافة» (§3.7) */
  keyNames: { enter: 'Enter', space: 'مسافة', esc: 'Esc' },

  builtBy: (handle: string): AboutPart[] => ['من صنع ', handleLink(handle)],
  footerNote: 'يجمع Novus بيانات مدارية ورصدًا للأرض وبيانات أخطار بيئية عامة. نحن لا نشغّل أيًا من هذه المستشعرات.',
}

export default about
