/**
 * Traditional Chinese copy for the About page (see docs/i18n/zh-Hant.md §1.1, §3.6, §3.7, §8, Appendix A): every
 * heading, paragraph, fact, credit and key.
 *
 * Why it reads this way: About is the owner talking plainly, a shade warmer than the results but still written standard
 * Chinese: 你 and 我們, short answers first (看不到。), no particles, no reassurance. The title, the lede, the section
 * names, the three short answers, the verdicts' longer words and the privacy rows are the guide's final lines, word for
 * word (這一切 / 如何*運作*。: the accent on the verb, so the accent subset carries 運 and 作). The privacy rows promise
 * exactly what the English promises: the stored location is 約 10 km 的大致範圍 (a 0.1° cell, never 見方), Cookie stays
 * Latin, a bot is 自動程式. Sentences join with nothing (sentenceGap ''), so `loaded` follows the CelesTrak paragraph
 * directly and each verdict's longer word follows its definition. A number in running text is tied to its unit or
 * measure word with U+00A0 (`10 km`, `6 小時`), as the landing does, so a wrapped paragraph never strands a unit; the
 * space before the number stays breakable. Product, agency, licence and person names, the key caps and OpenStreetMap's
 * attribution stay as they are. Hong Kong's 日 / 私隱 / 鳴謝 / 屏幕 / 甚麼 / 字體 / 地址 belong to the zh-Hant-HK overlay:
 * §1.4's keys, plus method.sgp4, whose 過去 7 天 is the lede's (noted on the key).
 */
import type en from '../en/about'
import type { AboutPart, LinkPart } from '../en/about'
import { fmt } from '@shared/i18n/format'
import { accent, num, type Part, type Rich } from '@shared/i18n/parts'

const f = fmt('zh-Hant')
/** Ties a number to its unit or measure word in running text */
const NB = ' '

const link = (...parts: Part[]): LinkPart => ({ link: parts })

const about: typeof en = {
  bar: '關於',
  close: '關閉',
  sectionsLabel: '章節',
  title: [['這一切'], ['如何', accent('運作'), '。']] as Rich[],
  lede: '透過名稱、座標、邊界框或 GeoJSON，在地球任何位置選擇感興趣區域。Novus 結合即時多災害環境遙測、衛星過境軌道幾何和公開衛星影像，全部使用公開資料。',

  sections: {
    short: '簡單來說',
    method: 'Novus 如何監測感興趣區域',
    words: '標籤的意思',
    accuracy: '限制與準確度',
    privacy: '隱私',
    credits: '致謝',
    keys: '鍵盤',
  },

  short: {
    live: {
      term: '是即時的嗎？',
      text: '環境遙測持續更新：Open-Meteo 天氣與空氣品質、GloFAS 河川流量、NASA FIRMS 熱點、USGS 地震和 NASA EONET 事件。光學衛星影像在拍攝後幾小時到幾天才會進入公開典藏。',
    },
    seeMe: {
      term: '影像能分辨出哪些細節？',
      text: `公開的 Sentinel-2 光學影像解析度為每像素 10${NB}m，Landsat 和 Sentinel-1 則為 15–20${NB}m，因此無法分辨個別的人或車輛。Novus 會篩查半徑 10、25 或 50${NB}km 區域的環境狀況，不用於監視。`,
    },
    every: {
      term: '會追蹤哪些感測器和衛星？',
      text: 'CelesTrak 中約有 400 顆公開的成像、雷達、氣象和載人航天衛星，另外還包括 NOAA-20 和 NOAA-21 上仍在運作的 VIIRS 熱感測器。2026 年退役的資料來源（MODIS Terra 和 VIIRS S-NPP）不納入；軍事或私人任務的成像目標不公開。',
    },
  },

  method: {
    orbits: [
      '每個在軌道上的物體都有一組描述其路徑的公開數字。',
      link('CelesTrak'),
      ` 根據美國太空軍的追蹤資料公開這些數字，我們每 6${NB}小時取得一份最新的。`,
    ] as AboutPart[],
    /** Follows the paragraph above with no space; one form for every count (zh has only `other`), 0 included */
    loaded: (count: number, stamp: string): AboutPart[] => [
      '這個頁面載入了 ',
      num(f.int(count)),
      `${NB}個物體，目錄更新於 `,
      num(stamp),
      '。',
    ],
    /**
     * zh-Hant-HK overlay (§1.4: 日 for every catalog-built day count, as in the lede; §1.4's key list misses this one):
     * `我們用標準軌道模型 SGP4 推算每顆衛星過去 7${NB}日的軌道，記下你選的地點每一次進入它可視範圍的時刻。`
     */
    sgp4: `Novus 使用 SGP4 推算每顆衛星過去 7${NB}天的軌道，找出飛越感興趣區域的時段，同時評估火災危險、GloFAS 洪水異常、Rothfusz 熱壓力、地表逕流飽和度和天氣尺度風暴氣壓。`,
    facts: {
      straightDown: {
        term: '正下方',
        text: `Sentinel-2 和 Landsat 直視正下方的一條地面帶，Sentinel-2 約 290${NB}km 寬，Landsat 約 185${NB}km。你必須在這條帶內。`,
      },
      /** Quotes the verdict name (§3.6) in 「」 */
      tilting: {
        term: '可傾斜的鏡頭',
        text: '很多商業衛星能傾斜 30° 至 45°。只要你在它的可轉向範圍內，我們就稱為「或許曾對準這裡」。',
      },
      daylight: { term: '日光', text: '一般相機需要陽光。天黑時的過境不會算作照片。' },
      radar: {
        term: '雷達',
        text: 'Sentinel-1 不需要陽光。它發出微波並記錄回波，所以能穿透雲層、在夜間觀測，視線偏向軌道的一側。它的影像也是公開的，所以我們會以灰階顯示：亮的是粗糙地面和建築物，暗的是平靜的水面。',
      },
      weather: {
        term: '氣象衛星',
        text: `有幾顆定點在赤道上空，每 10${NB}分鐘注視半個地球。只要你在它們那一側，每一張影像都涵蓋你所在的地方。`,
      },
      observability: {
        term: '多雲時優先採用 SAR',
        text: '當光學影像平均雲量超過 40%（或沒有無雲的光學影像）時，Novus 不會根據雲層遮蔽的影像作出判斷，並在可觀測性標記和證據集裡提高 Sentinel-1 SAR 雷達的優先順序。',
      },
      hazards: {
        term: '已核驗的簡報 [E1..E7]',
        text: '每份情勢簡報都會將陳述直接連結至經伺服器核驗的證據標記（[E1] 至 [E7]），涵蓋危險評分、地表天氣、空氣品質、軌道覆蓋、FIRMS 熱點、IPCC Tier-1 暴露程度和 GloFAS 河川流量。',
      },
    },
    archives:
      '影像來自 Microsoft Planetary Computer、Element 84 Earth Search、NASA GIBS 和 EUMETSAT Meteosat；邊緣端點（/api/analyze、/api/firms、/api/planetary、/api/insights）整合即時天氣、空氣品質、洪水、熱異常和全球災害資料流。',
    photoFacts: {
      touchUps: {
        term: '修飾',
        text: 'Sentinel-2 和 Landsat 的照片經過色彩平衡、平滑和輕微銳化，以適合你的螢幕，整張照片的處理方式都一樣。沒有添加或移除任何東西。',
      },
      whichWayUp: {
        term: '哪邊朝上',
        text: 'Sentinel-2 和 Landsat 的照片沿用影像庫為這個地點使用的地圖網格，所以北方可能偏離正上方幾度。打開照片時，它的 N 箭頭會指出確切方向。',
      },
    },
  },

  /** The guide's longer words (§3.6), said right after each verdict's definition */
  verdictMore: {
    imaged: '我們顯示的，就是真實的影像。',
    likely: '影像還沒公開，或是因為雲太多被捨棄了。',
    could: '我們無從得知它是否真的看了。',
    overhead: '',
  },

  accuracy: {
    positions: {
      term: '確切位置',
      text: `公開的軌道資料精確到約 1${NB}km，而且每天會稍微漂移。時間可能有幾秒誤差。`,
    },
    secret: { term: '秘密衛星', text: '軌道上一些最好的相機屬於軍方。它們不會出現在這裡。' },
    clouds: {
      term: '雲',
      text: '許多光學過境拍到的只有雲。Novus 會檢查目標區域上方的 64×64 SCL/QA_PIXEL 遮罩，並在雲量超過 40% 時停止光學分析。',
    },
    screening: {
      term: '災害篩查範圍',
      text: '災害指數衡量周遭環境危險，不評估當地防洪設施、起火原因或工程檢查。暴露程度估算採用均勻的 IPCC Tier-1 生物量密度（150 tC/ha）；375 m 解析度的 VIIRS 偵測的是正在發生的熱異常，而非已冷卻的痕跡。',
    },
    delays: { term: '延遲', text: '天氣、GloFAS、FIRMS、USGS 和 EONET 資料流持續更新，但光學典藏影像區塊可能要幾小時到兩天才會發布。' },
  },

  /** Exactly what the English promises, no more and no less (§8) */
  privacy: {
    where: { term: '在哪裡運算', text: '軌道計算和地球繪製在你的瀏覽器中執行；Novus 邊緣路由（/api/analyze、/api/firms、/api/planetary、/api/insights）彙整開放的環境與災害資料流。' },
    kept: {
      term: '我們保留什麼',
      text: '釘選在監測清單中的感興趣區域會將選取的地點標籤、四捨五入後的座標、半徑和快照評分儲存在可選的 Supabase RPC 或瀏覽器儲存空間。彙總使用統計只計算約 10 km 網格和分享的檢視，不包含 IP 位址或追蹤 Cookie。',
    },
    others: {
      term: '還有誰看得到',
      text: '內建資料片段可離線解析大多數地名；線上搜尋會查詢 Open-Meteo、Photon 或 Nominatim。影像和災害資料流會連線至 Planetary Computer、Element 84、NASA（GIBS、FIRMS、EONET）、USGS、EUMETSAT、Copernicus CDSE，以及設定後可用的 Gemini 或 Earth Engine。',
    },
    links: {
      term: '分享連結',
      text: `只在你分享時才會建立。任何拿到連結的人都會看到地名、取整到約 1${NB}km 的位置，以及你選的那次過境。`,
    },
  },

  credits: {
    madeBy: { who: '製作', text: (handle: string): AboutPart[] => ['GitHub 上的 ', link(handle)] },
    support: { who: '支持', text: [link('幫 Novus 保持免費 :)')] as AboutPart[] },
    monitoring: {
      who: '災害與氣候',
      text: 'Open-Meteo 天氣與空氣品質、Copernicus GloFAS 洪水；NASA FIRMS VIIRS NOAA-20/21；USGS 地震災害；NASA EONET。',
    },
    gibs: '影像來自 NASA 的 GIBS（EOSDIS 的一部分）。GOES 經由 NOAA 和 CIRA，Himawari 經由 JMA。',
    archives: {
      who: '影像庫',
      text: `Microsoft Planetary Computer 和 Element 84 Earth Search；Landsat 的 15${NB}m 波段來自 Copernicus Data Space Ecosystem。`,
    },
    orbits: { who: '軌道', text: '軌道根數來自 CelesTrak。SGP4 由 satellite.js 提供。' },
    /** OpenStreetMap's attribution stays in the words it prescribes */
    placeNames: { who: '地名', text: 'Photon by komoot。地圖資料 © OpenStreetMap contributors (ODbL)。' },
    textures: { who: '地球貼圖', text: 'Solar System Scope（CC BY 4.0），來自 NASA Blue Marble 和 Black Marble。' },
    type: { who: '字型', text: 'Instrument Sans 和 Serif 由 Instrument 設計，Martian Mono 由 Evil Martians 設計（SIL OFL）。' },
  },

  keys: {
    search: '搜尋地點',
    suggestions: '在建議中移動',
    choose: '選擇',
    passes: '逐次切換過境',
    photos: '上一張／下一張',
    expand: '放大影像',
    zoom: '縮放（放大後）',
    play: '開始或暫停重播',
    back: '返回或關閉',
    help: '本頁',
  },
  /** The key caps as keyboards in both regions print them (空白鍵 / 空格鍵 split the regions) */
  keyNames: { enter: 'Enter', space: 'Space', esc: 'Esc' },

  builtBy: (handle: string): AboutPart[] => ['由 ', link(handle), ' 在 GitHub 製作'],
  footerNote: '以公開軌道、地球觀測和災害遙測資料建置。我們不操作其中任何一種感測器。',
}
export default about
