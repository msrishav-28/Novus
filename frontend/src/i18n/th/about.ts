/**
 * Thai copy for the About page («เว็บไซต์นี้ทำงานอย่างไร», src/ui/pages/AboutPage.tsx; see docs/i18n/th.md §1, §2,
 * §3.6, §3.7, §4, §5.3, §6, §8.1): every heading, paragraph, fact, credit and key.
 *
 * Why it reads this way:
 *  - The title is «เว็บไซต์นี้ / ทำงานอย่างไร»: Thai writes a "how it works" heading as this noun clause, with no
 *    question mark (it is a heading, not a question put to the reader) and no full stop (rule 2: the English comment's
 *    full stop does not apply). The accent is the verb «ทำงาน» alone; the brand takes its class noun «เว็บไซต์» here
 *    because the sentence needs a subject (§4.3).
 *  - About is the owner's plain voice: «คุณ», a little more conversational than the results, «เรา» for we, no
 *    particles (§1.1). The three short questions are the ones a reader would ask, with «?» closed up, and the reader
 *    speaks as «ฉัน»; «มันมองเห็นฉันไหม?» is the guide's own line and the one place «มัน» stays (§1.3). Every other
 *    sentence about a satellite drops the subject or names the part («เรดาร์», «กล้อง», «ดาวเทียมเหล่านั้น»).
 *  - No full stop, no comma between clauses: each sentence is short and opens on its subject or its time, so the space
 *    reads as the stop (§6.1). That is why `orbits` ends bare and `loaded` (joined to it by the page's sentence gap)
 *    opens on «หน้านี้», and why the credit rows are reordered so two Latin names never meet across a sentence break
 *    («…จาก CelesTrak คำนวณ SGP4 ด้วย satellite.js», «…(ส่วนหนึ่งของ EOSDIS) ภาพ GOES จาก…»).
 *  - Glossary words throughout (§4.1): «การโคจรผ่าน» counted with «ครั้ง», «คลังภาพ», «เผยแพร่สู่สาธารณะ», «พิกเซล»,
 *    «แนวกวาดภาพ» (the English "strip"), «แนวโคจรบนพื้นโลก», «กล้องที่หันได้», «อยู่ในระยะ», «เชิงพาณิชย์», «เฟรม»,
 *    «ดาวเทียมอุตุนิยมวิทยา», «โลกทั้งซีก». «ภาพถ่าย» only where the English says photo of Sentinel-2, Landsat or
 *    daylight cameras; anything that can be radar, a mosaic or a full-disc frame is «ภาพ» (§0), so the lede, the
 *    archives paragraph, the privacy row and the footer say «ภาพ». Tracking is «ติดตาม», never the product verb; the
 *    weather satellites, which the English says "watch" half the planet, do take «เฝ้ามอง».
 *  - "Spy satellites" is «ดาวเทียมข่าวกรอง» (intelligence satellites): §2.3 keeps «ดาวเทียมสอดแนม» out of the product.
 *  - The tilting row quotes the could verdict's title in “…” («อาจหันมามอง», §3.6). verdictMore is the next sentence
 *    after each definition from the 'verdicts' namespace: the could one follows that definition's «ได้หันมามองหรือไม่»
 *    with the shorter «ได้มองจริงหรือไม่» (the guide's own `could.camera` words), not the same clause twice, and
 *    stays «เราไม่อาจรู้ได้» (§8.1). The likely one says the picture «ไม่ได้เก็บไว้», with no «ถูก» passive (§2.2).
 *    The yes/no answers are «ไม่» after a verb question and «ไม่ใช่» after «นี่คือ…ไหม?». A built-in list is one
 *    «ที่ฝังมากับเว็บไซต์»: «รายชื่อที่อยู่…» would be read as a list of addresses. Nothing says a person was seen: «มองเห็น»
 *    appears only in the reader's question, in what radar does to cloud, and in what a model says was in view.
 *  - The privacy rows say exactly what the English says, no reassurance added (§8.1): "never" is «ไม่…เลย» on what we
 *    do, and "may set" stays «อาจ».
 *  - Counts are noun, number, classifier, the number tied by a no-break space (§5.3, §6.6): «วัตถุ 16,893 ชิ้น» (objects
 *    in orbit are counted «ชิ้น»), «ทุก 6 ชั่วโมง», «7 วัน». Zero is its own sentence. Units are international
 *    symbols; degrees close up («30° ถึง 45°»). The north arrow is «N», as the photo viewer labels it.
 *  - Licence lines, product, agency, typeface and person names, the stamp and the key caps stay as they are (Thai
 *    keyboards print Enter, Space and Esc in Latin letters); OpenStreetMap's credit is left in its own form.
 */
import type en from '../en/about'
import type { AboutPart, LinkPart } from '../en/about'
import { fmt } from '@shared/i18n/format'
import { accent, num, type Part, type Rich } from '@shared/i18n/parts'

const f = fmt('th')

const link = (...parts: Part[]): LinkPart => ({ link: parts })

const about: typeof en = {
  bar: 'เกี่ยวกับ',
  close: 'ปิด',
  sectionsLabel: 'หัวข้อ',
  title: [['เว็บไซต์นี้'], [accent('ทำงาน'), 'อย่างไร']] as Rich[],
  lede: 'เลือกพื้นที่ที่สนใจได้ทุกแห่งบนโลกด้วยชื่อ พิกัด กรอบสี่เหลี่ยม หรือ GeoJSON Novus ผสานข้อมูลโทรมาตรสิ่งแวดล้อมหลายภัยแบบสด เรขาคณิตการโคจรผ่านของดาวเทียม และภาพถ่ายดาวเทียมสาธารณะ ทั้งหมดใช้ข้อมูลสาธารณะ',

  sections: {
    short: 'ฉบับย่อ',
    method: 'Novus ติดตามพื้นที่อย่างไร',
    words: 'ความหมายของป้ายกำกับ',
    accuracy: 'ข้อจำกัดและความแม่นยำ',
    privacy: 'ความเป็นส่วนตัว',
    credits: 'เครดิต',
    keys: 'แป้นพิมพ์',
  },

  short: {
    live: {
      term: 'เป็นภาพสดไหม?',
      text: 'ข้อมูลโทรมาตรสิ่งแวดล้อมอัปเดตต่อเนื่อง ทั้งสภาพอากาศและคุณภาพอากาศจาก Open-Meteo ปริมาณน้ำไหลในแม่น้ำจาก GloFAS จุดความร้อนจาก NASA FIRMS แผ่นดินไหวจาก USGS และเหตุการณ์จาก NASA EONET ส่วนภาพดาวเทียมเชิงแสงจะเข้าสู่คลังสาธารณะหลังบันทึกภาพไม่กี่ชั่วโมงถึงสองสามวัน',
    },
    seeMe: {
      term: 'ภาพแสดงรายละเอียดได้แค่ไหน?',
      text: 'ภาพเชิงแสงสาธารณะจาก Sentinel-2 มีความละเอียด 10 m ต่อพิกเซล ส่วน Landsat และ Sentinel-1 อยู่ที่ 15–20 m จึงแยกแยะบุคคลหรือยานพาหนะรายชิ้นไม่ได้ Novus ตรวจสภาพแวดล้อมในพื้นที่รัศมี 10, 25 หรือ 50 km ไม่ได้ใช้เพื่อเฝ้าระวัง',
    },
    every: {
      term: 'ติดตามเซนเซอร์และดาวเทียมใดบ้าง?',
      text: 'ดาวเทียมสาธารณะราว 400 ดวงจาก CelesTrak ทั้งดาวเทียมถ่ายภาพ เรดาร์ อุตุนิยมวิทยา และดาวเทียมที่มีมนุษย์ควบคุม รวมถึงเซนเซอร์ความร้อน VIIRS ที่ยังทำงานบน NOAA-20 และ NOAA-21 เราไม่นำฟีดที่ยุติในปี 2026 (MODIS Terra และ VIIRS S-NPP) มาใช้ และเป้าหมายการถ่ายภาพทางทหารหรือภาคเอกชนไม่เปิดเผยต่อสาธารณะ',
    },
  },

  method: {
    orbits: [
      'วัตถุทุกชิ้นในวงโคจรมีชุดตัวเลขสาธารณะที่บอกเส้นทางของวัตถุนั้น ',
      link('CelesTrak'),
      ' เผยแพร่ตัวเลขเหล่านี้จากข้อมูลการติดตามของกองทัพอวกาศสหรัฐอเมริกา และเราดึงสำเนาใหม่ทุก 6\u00a0ชั่วโมง',
    ] as AboutPart[],
    // Follows `orbits` after the page's sentence gap; zero is its own sentence (§5.3). The stamp closes the line.
    loaded: (count: number, stamp: string): AboutPart[] =>
      count <= 0
        ? ['หน้านี้ไม่ได้โหลดวัตถุใด ดึงข้อมูลเมื่อ ', num(stamp)]
        : ['หน้านี้โหลดวัตถุ ', num(f.int(count)), '\u00a0ชิ้น ดึงข้อมูลเมื่อ ', num(stamp)],
    sgp4: 'Novus คำนวณตำแหน่งดาวเทียมแต่ละดวงด้วย SGP4 ย้อนหลังเจ็ดวันเพื่อค้นหาการโคจรผ่านพื้นที่ที่คุณสนใจ พร้อมประเมินอันตรายจากไฟป่า ความผิดปกติของน้ำท่วมจาก GloFAS ภาวะเครียดจากความร้อนแบบ Rothfusz ความอิ่มตัวของน้ำไหลบ่า และความกดอากาศของพายุในระดับซินอปติกไปพร้อมกัน',
    facts: {
      straightDown: {
        term: 'มองตรงลงมา',
        text: 'Sentinel-2 และ Landsat มองตรงลงมายังพื้นดินเป็นแนวกวาดภาพ ของ Sentinel-2 กว้างราว 290\u00a0km ของ Landsat กว้าง 185\u00a0km คุณต้องอยู่ในแนวนั้น',
      },
      tilting: {
        term: 'กล้องที่หันได้',
        text: 'ดาวเทียมเชิงพาณิชย์จำนวนมากเอียงได้ 30° ถึง 45° ถ้าคุณอยู่ในระยะ เราเรียกว่า “อาจหันมามอง”',
      },
      daylight: {
        term: 'แสงกลางวัน',
        text: 'กล้องทั่วไปต้องใช้แสงอาทิตย์ การโคจรผ่านตอนมืดไม่นับเป็นภาพถ่ายเลย',
      },
      radar: {
        term: 'เรดาร์',
        text: 'Sentinel-1 ไม่ต้องใช้แสงอาทิตย์ เรดาร์ส่งคลื่นไมโครเวฟออกไปแล้วบันทึกคลื่นที่สะท้อนกลับ จึงมองทะลุเมฆและมองเห็นตอนกลางคืน โดยมองเฉียงไปด้านหนึ่งของแนวโคจรบนพื้นโลก ภาพเรดาร์เหล่านี้เผยแพร่สู่สาธารณะเช่นกัน เราจึงแสดงเป็นภาพสีเทา ส่วนสว่างคือพื้นขรุขระและอาคาร ส่วนมืดคือผิวน้ำนิ่ง',
      },
      weather: {
        term: 'ดาวเทียมอุตุนิยมวิทยา',
        text: 'มีไม่กี่ดวงที่ลอยนิ่งเหนือเส้นศูนย์สูตรและเฝ้ามองโลกทั้งซีกทุก 10\u00a0นาที ถ้าคุณอยู่บนซีกโลกด้านนั้น คุณอยู่ในทุกเฟรม',
      },
      observability: {
        term: 'จัดลำดับ SAR เมื่อมีเมฆ',
        text: 'เมื่อเมฆปกคลุมภาพเชิงแสงโดยเฉลี่ยเกิน 40% (หรือไม่มีภาพเชิงแสงที่ท้องฟ้าโปร่ง) Novus จะงดสรุปจากภาพที่เมฆบดบัง และเพิ่มลำดับความสำคัญของเรดาร์ SAR จาก Sentinel-1 ในป้ายสถานะการสังเกตการณ์และชุดหลักฐาน',
      },
      hazards: {
        term: 'รายงานที่ตรวจสอบแล้ว [E1..E7]',
        text: 'รายงานสถานการณ์ทุกฉบับเชื่อมโยงข้อกล่าวอ้างกับป้ายหลักฐาน [E1] ถึง [E7] ที่เซิร์ฟเวอร์ตรวจสอบแล้ว ครอบคลุมคะแนนภัย สภาพอากาศใกล้พื้นดิน คุณภาพอากาศ ความครอบคลุมจากวงโคจร จุดความร้อน FIRMS การประเมินการเปิดรับความเสี่ยง IPCC Tier-1 และปริมาณน้ำไหลในแม่น้ำ GloFAS',
      },
    },
    archives:
      'ภาพมาจาก Microsoft Planetary Computer, Element 84 Earth Search, NASA GIBS และ EUMETSAT Meteosat ส่วนบริการ edge (/api/analyze, /api/firms, /api/planetary, /api/insights) รวมฟีดสภาพอากาศ คุณภาพอากาศ น้ำท่วม ความร้อน และภัยทั่วโลกแบบสด',
    photoFacts: {
      touchUps: {
        term: 'การปรับแต่งภาพ',
        text: 'เราปรับสมดุลสี ทำให้ภาพเรียบขึ้น และเพิ่มความคมเล็กน้อยให้ภาพถ่ายจาก Sentinel-2 และ Landsat เพื่อให้เหมาะกับหน้าจอของคุณ โดยทำเหมือนกันทั้งภาพ ไม่เพิ่มและไม่ลบสิ่งใด',
      },
      whichWayUp: {
        term: 'ด้านไหนคือด้านบน',
        text: 'ภาพถ่ายจาก Sentinel-2 และ Landsat ใช้ตารางพิกัดแผนที่ของคลังภาพสำหรับสถานที่ของคุณ ทิศเหนือจึงอาจเอียงจากแนวตั้งไม่กี่องศา เมื่อคุณเปิดภาพถ่าย ลูกศร N ชี้ว่าทิศเหนืออยู่ทางใดอย่างแม่นยำ',
      },
    },
  },

  verdictMore: {
    imaged: 'ถ้าเราแสดงภาพ ภาพนั้นคือภาพจริง',
    likely: 'ภาพยังไม่เผยแพร่สู่สาธารณะ หรือไม่ได้เก็บไว้เพราะเมฆ',
    could: 'เราไม่อาจรู้ได้ว่าได้มองจริงหรือไม่',
    overhead: '',
  },

  accuracy: {
    positions: {
      term: 'ตำแหน่งที่แม่นยำ',
      text: 'ข้อมูลวงโคจรสาธารณะแม่นยำในระดับราว 1\u00a0km และคลาดเคลื่อนเพิ่มขึ้นเล็กน้อยทุกวัน เวลาอาจคลาดเคลื่อนได้ไม่กี่วินาที',
    },
    secret: {
      term: 'ดาวเทียมลับ',
      text: 'กล้องที่ดีที่สุดในวงโคจรบางตัวเป็นของกองทัพ ดาวเทียมเหล่านั้นไม่ปรากฏที่นี่',
    },
    clouds: {
      term: 'เมฆ',
      text: 'การโคจรผ่านเพื่อถ่ายภาพเชิงแสงจำนวนมากบันทึกได้เพียงเมฆ Novus ตรวจหน้ากาก SCL/QA_PIXEL ขนาด 64×64 เหนือพื้นที่เป้าหมาย และงดวิเคราะห์ภาพเชิงแสงเมื่อเมฆปกคลุมเกิน 40%',
    },
    screening: {
      term: 'ขอบเขตการประเมินภัย',
      text: 'ดัชนีภัยวัดอันตรายสิ่งแวดล้อมโดยรอบ ไม่ได้ประเมินระบบป้องกันน้ำท่วมในพื้นที่ สาเหตุการจุดติดไฟ หรือการตรวจสอบทางวิศวกรรม ค่าประมาณการเปิดรับความเสี่ยงใช้ความหนาแน่นชีวมวล IPCC Tier-1 แบบสม่ำเสมอ (150 tC/ha) และ VIIRS ความละเอียด 375 m ตรวจจับความผิดปกติของความร้อนที่กำลังเกิดขึ้น ไม่ใช่ร่องรอยไฟที่เย็นลงแล้ว',
    },
    delays: { term: 'ความล่าช้า', text: 'ฟีดสภาพอากาศ GloFAS, FIRMS, USGS และ EONET อัปเดตต่อเนื่อง แต่ภาพจากคลังเชิงแสงอาจใช้เวลาหลายชั่วโมงถึงสองวันกว่าจะเผยแพร่' },
  },

  privacy: {
    where: { term: 'ทำงานที่ไหน', text: 'การคำนวณวงโคจรและการแสดงผลลูกโลกเกิดขึ้นในเบราว์เซอร์ของคุณ ส่วน edge route ของ Novus (/api/analyze, /api/firms, /api/planetary, /api/insights) รวบรวมฟีดสิ่งแวดล้อมและภัยแบบเปิด' },
    kept: {
      term: 'สิ่งที่เราเก็บ',
      text: 'พื้นที่ที่ปักหมุดไว้ในรายการติดตามจะเก็บป้ายชื่อสถานที่ที่เลือก พิกัดที่ปัดเศษ รัศมี และคะแนน ณ เวลานั้นใน Supabase RPC แบบเลือกใช้หรือที่จัดเก็บของเบราว์เซอร์ สถิติการใช้งานแบบรวมจะนับเฉพาะเซลล์ขนาดราว 10 km และมุมมองที่แชร์ โดยไม่มีที่อยู่ IP หรือคุกกี้ติดตาม',
    },
    others: {
      term: 'ใครเห็นอีกบ้าง',
      text: 'ชุดข้อมูลที่ฝังไว้ช่วยค้นหาชื่อสถานที่ส่วนใหญ่แบบออฟไลน์ ส่วนการค้นหาออนไลน์จะสอบถาม Open-Meteo, Photon หรือ Nominatim ภาพและฟีดภัยเชื่อมต่อกับ Planetary Computer, Element 84, NASA (GIBS, FIRMS, EONET), USGS, EUMETSAT, Copernicus CDSE และ Gemini หรือ Earth Engine เมื่อมีการตั้งค่า',
    },
    links: {
      term: 'ลิงก์แชร์',
      text: 'สร้างขึ้นเมื่อคุณแชร์เท่านั้น ทุกคนที่มีลิงก์จะเห็นชื่อสถานที่ จุดที่ปัดเศษในระดับราว 1\u00a0km และการโคจรผ่านครั้งที่คุณเลือก',
    },
  },

  credits: {
    madeBy: { who: 'สร้างโดย', text: (handle: string): AboutPart[] => ['', link(handle), ' บน GitHub'] },
    support: { who: 'สนับสนุน', text: [link('ช่วยให้ Novus ฟรีต่อไป :)')] as AboutPart[] },
    monitoring: {
      who: 'ภัยและภูมิอากาศ',
      text: 'สภาพอากาศและคุณภาพอากาศจาก Open-Meteo และน้ำท่วม Copernicus GloFAS; NASA FIRMS VIIRS NOAA-20/21; ภัยแผ่นดินไหว USGS; NASA EONET',
    },
    gibs: 'ภาพจาก GIBS ของ NASA (ส่วนหนึ่งของ EOSDIS) ภาพ GOES จาก NOAA และ CIRA ภาพ Himawari จาก JMA',
    archives: {
      who: 'คลังภาพ',
      text: 'Microsoft Planetary Computer และ Element 84 Earth Search ช่วงคลื่น 15\u00a0m ของ Landsat จาก Copernicus Data Space Ecosystem',
    },
    orbits: { who: 'วงโคจร', text: 'องค์ประกอบวงโคจรจาก CelesTrak คำนวณ SGP4 ด้วย satellite.js' },
    placeNames: { who: 'ชื่อสถานที่', text: 'Photon โดย komoot ข้อมูลแผนที่ © OpenStreetMap contributors (ODbL)' },
    textures: {
      who: 'พื้นผิวโลก',
      text: 'Solar System Scope (CC BY 4.0) จาก Blue Marble และ Black Marble ของ NASA',
    },
    type: {
      who: 'แบบอักษร',
      text: 'Instrument Sans และ Serif โดย Instrument และ Martian Mono โดย Evil Martians (SIL OFL)',
    },
  },

  keys: {
    search: 'ค้นหาสถานที่',
    suggestions: 'เลื่อนดูคำแนะนำ',
    choose: 'เลือก',
    passes: 'เลื่อนดูการโคจรผ่านทีละครั้ง',
    photos: 'ภาพก่อนหน้า / ถัดไป',
    expand: 'ขยายภาพ',
    zoom: 'ซูม (เมื่อขยายภาพ)',
    play: 'เล่นหรือหยุดการเล่นซ้ำชั่วคราว',
    back: 'ย้อนกลับ หรือปิด',
    help: 'หน้านี้',
  },
  keyNames: { enter: 'Enter', space: 'Space', esc: 'Esc' },

  builtBy: (handle: string): AboutPart[] => ['สร้างโดย ', link(handle), ' บน GitHub'],
  footerNote: 'สร้างจากข้อมูลวงโคจร การสังเกตการณ์โลก และโทรมาตรภัยสาธารณะ เราไม่ได้ดำเนินงานเซนเซอร์เหล่านี้',
}
export default about
