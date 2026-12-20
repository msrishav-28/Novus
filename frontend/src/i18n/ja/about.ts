/**
 * Japanese copy for the About page (see docs/i18n/ja.md §1.1, §1.4, §3.5, §3.7, §8): every heading, paragraph, fact,
 * credit and key.
 *
 * Why it reads this way: About is the long-form register, plain form (常体) and a little conversational, so its
 * questions end in ？ and its answers are short (見えない。違う。). It starts from the guide's reference lines (§3.7): the
 * title このサイトの／*仕組み*。 (the accent on 仕組み alone, the full stop outside it), the three short answers, the
 * privacy rows, the keys and the footer word for word. Where a reference line read wrong on the page, native review
 * rewrote it, and the guide's own rules decide: CelesTrak publishes but このサイト fetches (a zero subject after a
 * て-join would make CelesTrak do both); the radar images are shown because they are public, and grey is a separate
 * sentence; no それ / それら for "it" / "they" (§2.4); two names are AとB (§5.4), and the font licence and the
 * textures' source are sentences of their own, so neither reads as one more name in a list. "We" otherwise has no
 * subject at all (保存するもの, 数えている); 私たち appears only where a contrast needs it (その中身を私たちが読むことはない。),
 * and あなた only in the one sanctioned answer (あなたの姿は写らない。). A verdict is quoted by its exact title in 「」
 * (「向ければ見えた」と呼ぶ). verdictMore is read straight after each verdict's definition (§3.5), so it refers back to it
 * instead of repeating it (確かめる方法もない。, not a second 実際に見たかどうか). Privacy says what the English says and
 * nothing more: never 匿名 or 安心. Sentences join with nothing (sentenceGap ''), so `loaded` (このページは…) follows
 * the CelesTrak paragraph directly. A number and its counter touch (6時間, 宇宙物体16,893個); a number and an SI unit
 * keep one no-break space (10 m); prose ranges take 〜 (U+301C). Credits keep every product, agency, licence and
 * person's name, JMA is 気象庁, and OpenStreetMap's attribution stays in English, as its guidelines word it.
 */
import type en from '../en/about'
import type { AboutPart, LinkPart } from '../en/about'
import { fmt } from '@shared/i18n/format'
import { accent, num, type Part, type Rich } from '@shared/i18n/parts'

const f = fmt('ja')

const link = (...parts: Part[]): LinkPart => ({ link: parts })

const about: typeof en = {
  bar: '概要',
  close: '閉じる',
  sectionsLabel: 'セクション',
  /** Two display lines, the accent on 仕組み alone and the full stop outside it; the parts touch. */
  title: [['このサイトの'], [accent('仕組み'), '。']] as Rich[],
  lede: '地球上のどこでも、地名、座標、バウンディングボックス、GeoJSONで対象エリアを選べる。Novusは複数の環境リスクに関する最新テレメトリ、衛星の軌道通過位置、公開衛星画像を、すべてオープンデータで組み合わせる。',

  sections: {
    short: '要点',
    method: 'Novusによる対象エリアの監視方法',
    words: 'ラベルの意味',
    accuracy: '限界と精度',
    privacy: 'プライバシー',
    credits: 'クレジット',
    keys: 'キーボード',
  },

  short: {
    live: {
      term: '何がリアルタイム？',
      text: '環境テレメトリは継続的に更新される。Open-Meteoの気象・大気質とGloFASの河川流量、NASA FIRMSの熱異常、USGSの地震、NASA EONETのイベントが対象。光学衛星画像は撮影から数時間〜数日後に公開アーカイブへ届く。',
    },
    seeMe: { term: '画像で何がわかる？', text: '公開されているSentinel-2の光学画像は1ピクセル10 m、LandsatとSentinel-1は15〜20 m。個人や車両を見分けることはできない。Novusが調べるのは10、25、50 kmのエリアの環境状況であり、監視ではない。' },
    every: {
      term: '追跡対象のセンサーや衛星は？',
      text: 'CelesTrakの公開データにある画像・レーダー・気象・有人衛星約400基と、稼働中の熱赤外センサーVIIRS NOAA-20、NOAA-21。2026年に終了したデータ（MODIS Terra、VIIRS S-NPP）は含めず、軍や民間の撮影対象も公開されていない。',
    },
  },

  method: {
    orbits: [
      '軌道上のすべての物体には、その経路を表す公開の数値がある。',
      link('CelesTrak'),
      'が米宇宙軍の追跡データから公開している。このサイトは、その最新版を6時間ごとに取得している。',
    ] as AboutPart[],
    /**
     * Follows the paragraph above with no space between sentences. The count is mono with 個 right after it; the stamp
     * reads like the HUD's readout (取得 2026-11-08 03:34Z) inside prose parentheses. An empty catalog gets its own
     * sentence, never 0個.
     */
    loaded: (count: number, stamp: string): AboutPart[] =>
      count > 0
        ? ['このページは宇宙物体', num(f.int(count)), '個を読み込んだ（取得 ', num(stamp), '）。']
        : ['このページが読み込んだ宇宙物体はない（取得 ', num(stamp), '）。'],
    sgp4: 'NovusはSGP4で過去7日間の各衛星の軌道を計算し、対象エリア上空の通過を求める。同時に、森林火災の危険度、GloFASの洪水異常、Rothfusz方式の暑熱ストレス、地表流出の飽和度、総観規模の嵐の気圧を評価する。',
    facts: {
      straightDown: {
        term: '真下を見る',
        text: 'Sentinel-2とLandsatは真下を見て、地表を帯状に撮影する。幅はSentinel-2が約290 km、Landsatが185 km。対象エリアがその帯に入っている必要がある。',
      },
      /** Quotes the could verdict's exact title (§3.5) */
      tilting: {
        term: '傾くカメラ',
        text: '商用光学センサーは進行方向から30〜45°横に向きを変えられる。エリアがその範囲内なら、Novusはその通過を「ここに向けられた可能性」と示す。',
      },
      daylight: { term: '日光', text: '光学カメラには太陽光が必要。夜間の通過では、目に見える画像は撮れない。' },
      radar: {
        term: 'レーダー',
        text: 'Sentinel-1はCバンド合成開口レーダーを搭載し、マイクロ波を照射して後方散乱を記録する。雲や暗闇の影響を受けない。起伏のある地形や建物は明るく、穏やかな水面は暗く写る。',
      },
      weather: {
        term: '気象衛星',
        text: '静止気象衛星は赤道上空から10〜30分ごとに地球の半球を観測する。対象エリアの仰角が5°を超えていれば、継続的に気象画像で覆われる。',
      },
      observability: {
        term: '雲が多い場合はSARを優先',
        text: '光学画像の平均雲量が40%を超える場合、または雲のない光学画像がない場合、Novusは雲に隠れた内容を断定せず、可観測性バッジと証拠一式でSentinel-1 SARレーダーの優先度を上げる。',
      },
      hazards: {
        term: '検証済み状況報告 [E1..E7]',
        text: '各状況報告の主張は、サーバーで検証された証拠バッジ（[E1]〜[E7]）に直接結びつく。対象は危険度、地上の天候、大気質、軌道カバレッジ、FIRMSの熱異常、IPCC Tier-1の曝露、GloFASの河川流量。',
      },
    },
    archives:
      '画像はMicrosoft Planetary Computer、Element 84 Earth Search、NASA GIBS、EUMETSAT Meteosatから取得する。エッジエンドポイント（/api/analyze、/api/firms、/api/planetary、/api/insights）が気象、大気質、洪水、熱、世界の危険データを統合する。',
    photoFacts: {
      touchUps: {
        term: '補正',
        text: 'Sentinel-2とLandsatのシーンは表示用に色を整え、平滑化し、少しだけシャープにする。処理はタイル全体に均一に適用し、何も足さず、何も取り除かない。',
      },
      whichWayUp: {
        term: '上はどちらか',
        text: 'Sentinel-2とLandsatの切り抜きは、アーカイブのUTM地図グリッドを保つため、北が垂直から数度傾くことがある。N矢印は真北を示す。',
      },
    },
  },

  /**
   * Said straight after each verdict's definition (§3.5), with no gap between sentences, so each refers back to it
   * rather than repeating its words: その画像 is the definition's 実際の画像, the likely line gives only the two
   * reasons, and the could line answers 運用者は明かしていない with も.
   */
  verdictMore: {
    imaged: '表示するのは、その画像そのもの。',
    likely: '公開待ちか、雲が多くて破棄されたかのどちらか。',
    could: '確かめる方法もない。',
    overhead: '',
  },

  accuracy: {
    positions: {
      term: '正確な位置',
      text: '公開軌道要素の精度は約1 kmで、毎日わずかにずれる。そのため、予測した通過時刻は数秒変わることがある。',
    },
    secret: { term: '民間・軍事の機体', text: '高解像度の商用撮影任務や機密扱いの宇宙機は、公開アーカイブには掲載されない。' },
    clouds: {
      term: '雲',
      text: '光学通過の多くは雲だけを撮影する。Novusは対象上の64×64 SCL/QA_PIXELマスクを調べ、雲量が40%を超えると光学判定を保留する。',
    },
    screening: {
      term: '危険評価の範囲',
      text: '危険指数が測るのは周辺の環境リスクであり、地域の洪水防御、発火原因、工学的な点検ではない。曝露推定には一律のIPCC Tier-1バイオマス密度（150 tC/ha）を使い、375 m解像度のVIIRSが検出するのは冷えた痕跡ではなく、活動中の熱異常。',
    },
    delays: { term: '遅延', text: '気象、GloFAS、FIRMS、USGS、EONETのデータは継続的に更新されるが、光学アーカイブ画像の公開には数時間から2日かかることがある。' },
  },

  /** Exactly what the English promises, no more and no less (§8) */
  privacy: {
    where: { term: '処理場所', text: '軌道計算と地球儀の描画はブラウザ内で行う。Novusのエッジエンドポイント（/api/analyze、/api/firms、/api/planetary、/api/insights）は公開の危険・環境データを集約する。' },
    kept: {
      term: '保存するもの',
      text: 'ウォッチリストに固定したエリアには、選んだ場所のラベル、丸めた座標、半径、スナップショットのスコアを、任意のSupabase RPCまたはブラウザストレージに保存する。利用状況の集計は約10 kmのセルと共有ビューだけを数え、IPアドレスや追跡Cookieは使わない。',
    },
    others: {
      term: 'ほかにデータを受け取る相手',
      text: '組み込みデータが地名の大半をオフラインで解決し、オンライン検索ではOpen-Meteo、Photon、Nominatimに問い合わせる。画像と危険データの取得先はPlanetary Computer、Element 84、NASA（GIBS、FIRMS、EONET）、USGS、EUMETSAT、Copernicus CDSE。設定時にはGeminiやEarth Engineにも接続する。',
    },
    links: {
      term: '共有リンク',
      text: '状況報告や通過を共有したときだけ作られる。リンクを持つ人には、地名、約1 km単位に丸めた座標、共有した通過または要約が表示される。',
    },
  },

  /**
   * Names stay as written; only the joining words are Japanese (§3.7, §8). Two names are AとB (§5.4); what applies to
   * a whole line (the font licence, the textures' NASA source) is its own short sentence, not one more list item.
   */
  credits: {
    madeBy: { who: '制作', text: (handle: string): AboutPart[] => ['msrishav-28、Xの', link(handle)] },
    support: { who: '支援', text: [link('Novusの無料運営を応援する :)')] as AboutPart[] },
    monitoring: {
      who: '危険・気候データ',
      text: 'Open-Meteoの気象・大気質、Copernicus GloFASの洪水；NASA FIRMS VIIRS（NOAA-20/21）；USGS地震ハザード；NASA EONETイベント。',
    },
    gibs: '画像はNASAのGIBS（EOSDISの一部）から。GOESはNOAAとCIRA経由、Himawariは気象庁経由。',
    archives: {
      who: 'アーカイブ',
      text: 'Microsoft Planetary ComputerとElement 84 Earth Search。Landsatの15 mバンドはCopernicus Data Space Ecosystemから。',
    },
    orbits: { who: '軌道', text: 'CelesTrakの軌道要素。SGP4はsatellite.js。' },
    /** OpenStreetMap's attribution line stays in English, as its guidelines word it (§8) */
    placeNames: { who: '地名', text: 'Photon（komoot）。Map data © OpenStreetMap contributors (ODbL).' },
    textures: { who: '地球のテクスチャ', text: 'Solar System Scope（CC BY 4.0）。元はNASAのBlue MarbleとBlack Marble。' },
    type: { who: '書体', text: 'Instrument SansとInstrument Serif（Instrument）、Martian Mono（Evil Martians）。ライセンスはSIL OFL。' },
  },

  keys: {
    search: '場所を検索',
    suggestions: '候補を移動',
    choose: '決定',
    passes: '通過を順に見る',
    photos: '前 / 次の画像',
    expand: '画像を拡大',
    zoom: 'ズーム（拡大表示中）',
    play: 'リプレイの再生 / 一時停止',
    back: '戻る / 閉じる',
    help: 'このページ',
  },
  /** Japanese keyboards print Enter and Esc; the space bar is スペース */
  keyNames: { enter: 'Enter', space: 'スペース', esc: 'Esc' },

  builtBy: (handle: string): AboutPart[] => ['制作 ', link(handle)],
  footerNote: '公開の軌道データ、地球観測データ、環境リスクのテレメトリを利用している。これらのセンサーはどれも運用していない。',
}
export default about
