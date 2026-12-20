/**
 * Korean copy for the About page (see docs/i18n/ko.md §1.1, §1.3, §3.5, §3.7 "about", §5.7, §8): every heading,
 * paragraph, fact, credit and key.
 *
 * Why it reads this way: About is 한다체 a little looser than the panels, so the reader's questions are first person in
 * -ㄹ까? (내가 보일까?, 이게 위성 전부일까?) and the answers open short (안 보인다. · 꼭 그렇지는 않다. · 전부는
 * 아니다.). The lines are the guide's reference lines word for word. The title is 이렇게 / *돌아간다*. (the accent on
 * 돌아간다 alone, the full stop outside it, the glyphs the embedded accent subset already holds). "We" is never 우리 or
 * 저희: where who acts is the point (the lede, the CelesTrak fetch, what is kept), the actor is named, Novus가 /
 * Novus는 (vowel-final, 워치드), and elsewhere the subject drops. 당신 appears once, in the one sanctioned answer
 * (당신은 그보다 작다.). A verdict is quoted by its exact title in ‘ ’, and the particle after the quote follows the
 * title's last syllable (‘여기를 볼 수도 있었다’로). Particles after the fixed names follow how Korean readers say them
 * (CelesTrak이, Landsat은, Sentinel-2와, Nominatim으로, Blue Marble과). Privacy says exactly what the English says and
 * names who keeps what (Novus는 … 남기지 않는다), with no 익명 or 안심. NASA's Korean name goes once, in the GIBS
 * credit, with NOAA's and JMA's; every other agency stays a Latin acronym, and OpenStreetMap's attribution stays
 * English. A number and its counter touch (물체 16,893개, 6시간마다, 30~45도); a number and an SI unit keep one
 * no-break space (10 m); prose ranges take ~ with no spaces. `loaded` follows the CelesTrak paragraph after a space, and
 * an empty catalog has its own sentence, never 물체 0개.
 */
import type en from '../en/about'
import type { AboutPart, LinkPart } from '../en/about'
import { fmt } from '@shared/i18n/format'
import { accent, num, type Part, type Rich } from '@shared/i18n/parts'

const f = fmt('ko')

const link = (...parts: Part[]): LinkPart => ({ link: parts })

const about: typeof en = {
  bar: '소개',
  close: '닫기',
  sectionsLabel: '목차',
  /** Two display lines; the accent is 돌아간다 alone ("works", and "goes round"), the full stop outside it, touching. */
  title: [['이렇게'], [accent('돌아간다'), '.']] as Rich[],
  /** A conditional, not a command (고르면 …), with the actor named (Novus가) */
  lede: '지구 어디든 관심 영역을 지명, 좌표, 경계 상자, GeoJSON으로 선택할 수 있다. Novus는 여러 위험에 관한 실시간 환경 원격 측정, 위성 통과 궤적, 공개 위성 이미지를 모두 오픈 데이터로 결합한다.',

  sections: {
    short: '짧게 말하면',
    method: 'Novus가 관심 영역을 모니터링하는 방법',
    words: '분류가 뜻하는 것',
    accuracy: '한계와 정확도',
    privacy: '개인정보',
    credits: '크레딧',
    keys: '키보드',
  },

  short: {
    live: {
      term: '실시간으로 갱신되는 데이터는?',
      text: '환경 원격 측정은 계속 갱신된다. Open-Meteo의 날씨·대기질과 GloFAS의 하천 유량, NASA FIRMS의 열점, USGS의 지진, NASA EONET의 사건이 포함된다. 광학 위성 장면은 촬영 후 몇 시간에서 며칠이 지나야 공개 아카이브에 올라온다.',
    },
    seeMe: { term: '이미지에서 무엇을 식별할 수 있나?', text: '공개 Sentinel-2 광학 이미지의 해상도는 픽셀당 10 m, Landsat과 Sentinel-1은 15~20 m다. 따라서 사람이나 차량을 개별적으로 식별할 수 없다. Novus는 감시가 아니라 환경 상태를 살피기 위해 10, 25, 50 km 영역을 분석한다.' },
    every: {
      term: '어떤 센서와 위성을 추적하나?',
      text: 'CelesTrak의 공개 영상·레이더·기상·유인 위성 약 400기와 활성 열 센서 VIIRS NOAA-20, NOAA-21을 추적한다. 2026년에 종료된 데이터(MODIS Terra와 VIIRS S-NPP)는 제외하며, 군사 또는 민간 임무의 촬영 대상은 공개되지 않는다.',
    },
  },

  method: {
    orbits: [
      '궤도에 있는 모든 물체에는 그 경로를 나타내는 공개된 숫자 묶음이 있다. ',
      link('CelesTrak'),
      '이 미국 우주군의 추적 자료로 이를 공개하고, Novus는 6시간마다 새로 받아 온다.',
    ] as AboutPart[],
    /** After the paragraph above, past a space: the count in mono with 개 right after it, the stamp as it comes. */
    loaded: (count: number, stamp: string): AboutPart[] =>
      count > 0
        ? ['이 페이지는 물체 ', num(f.int(count)), '개를 불러왔다(받은 시각 ', num(stamp), ').']
        : ['이 페이지가 불러온 물체는 없다(받은 시각 ', num(stamp), ').'],
    sgp4: 'Novus는 SGP4로 지난 7일간 각 위성의 궤도를 계산해 관심 영역 상공을 지나는 시점을 찾는다. 동시에 산불 위험, GloFAS 홍수 이상, Rothfusz 열 스트레스, 지표 유출 포화도, 종관 규모 폭풍의 기압을 평가한다.',
    facts: {
      straightDown: {
        term: '바로 아래',
        text: 'Sentinel-2와 Landsat은 바로 아래를 보며, Sentinel-2는 폭 약 290 km, Landsat은 약 185 km의 지표 띠를 촬영한다. 관심 영역이 그 띠 안에 있어야 한다.',
      },
      /** Quotes the could verdict's title (§3.5) in ‘ ’; 로 follows its last syllable, 다 */
      tilting: {
        term: '기울이는 카메라',
        text: '상업용 광학 센서는 궤도 진행 방향에서 30~45도 벗어나 촬영할 수 있다. 영역이 촬영 범위 안에 있으면 Novus는 통과를 ‘여기를 향했을 수도 있음’으로 표시한다.',
      },
      daylight: { term: '햇빛', text: '광학 카메라에는 햇빛이 필요하다. 야간 통과로는 눈에 보이는 이미지를 얻을 수 없다.' },
      radar: {
        term: '레이더',
        text: 'Sentinel-1은 C 밴드 합성개구레이더를 탑재해 마이크로파를 보내고 후방산란을 기록하므로 구름과 어둠의 영향을 받지 않는다. 거친 지형과 구조물은 밝게, 잔잔한 물은 어둡게 나타난다.',
      },
      weather: {
        term: '기상위성',
        text: '정지궤도 영상기는 적도 위에서 10~30분마다 지구의 한쪽 반구를 훑는다. 관심 영역의 고도가 5도를 넘으면 날씨 영상에 계속 포함된다.',
      },
      observability: {
        term: '구름이 많을 때 SAR 우선',
        text: '평균 광학 구름량이 40%를 넘거나 구름 없는 광학 장면이 없으면, Novus는 구름에 가려진 내용을 단정하지 않고 관측 가능성 배지와 증거 묶음에서 Sentinel-1 SAR 레이더의 우선순위를 높인다.',
      },
      hazards: {
        term: '검증된 상황 보고서 [E1..E7]',
        text: '각 상황 보고서는 주장을 서버에서 검증한 증거 배지([E1]~[E7])에 직접 연결한다. 증거에는 위험 점수, 지표 날씨, 대기질, 궤도 범위, FIRMS 열점, IPCC Tier-1 노출도, GloFAS 하천 유량이 포함된다.',
      },
    },
    archives:
      '이미지는 Microsoft Planetary Computer, Element 84 Earth Search, NASA GIBS, EUMETSAT Meteosat에서 가져온다. 엣지 엔드포인트(/api/analyze, /api/firms, /api/planetary, /api/insights)가 실시간 날씨, 대기질, 홍수, 열, 전 세계 위험 데이터를 통합한다.',
    photoFacts: {
      touchUps: {
        term: '보정',
        text: 'Sentinel-2와 Landsat 장면은 표시를 위해 색을 보정하고 부드럽게 다듬은 뒤 살짝 선명하게 한다. 각 타일 전체에 같은 방식으로 적용하며, 더하거나 빼는 것은 없다.',
      },
      /** "N 화살표": the viewer's north arrow, labelled N */
      whichWayUp: {
        term: '어느 쪽이 위인가',
        text: 'Sentinel-2와 Landsat의 이미지 조각은 해당 위치에 대한 아카이브의 UTM 지도 격자를 유지하므로 북쪽이 수직 방향에서 몇 도 기울 수 있다. N 화살표는 진북을 가리킨다.',
      },
    },
  },

  /**
   * Read straight after each verdict's definition (§3.5), as its next sentence, so likely and could lean on it rather
   * than repeat it: likely keeps the definition's subject (이곳을 찍은 이미지는) and says 공개 전, not 공개되지 않았 again;
   * could answers the definition's 실제로 이쪽을 봤는지 with 그래서, a short last sentence.
   */
  verdictMore: {
    imaged: '보여 주는 이미지는 모두 실제 이미지다.',
    likely: '아직 공개 전이거나, 구름 때문에 버려졌다.',
    could: '그래서 알 길이 없다.',
    overhead: '',
  },

  accuracy: {
    positions: {
      term: '정확한 위치',
      text: '공개 궤도 요소의 정확도는 약 1 km이며 매일 조금씩 어긋난다. 따라서 예측한 통과 시각은 몇 초 달라질 수 있다.',
    },
    secret: { term: '민간·군사 자산', text: '고해상도 상업 촬영 임무와 기밀 우주선은 공개 아카이브에 나타나지 않는다.' },
    clouds: {
      term: '구름',
      text: '광학 통과의 상당수는 구름만 촬영한다. Novus는 목표 영역의 64×64 SCL/QA_PIXEL 마스크를 확인하고 구름량이 40%를 넘으면 광학 판정을 보류한다.',
    },
    screening: {
      term: '위험 선별 범위',
      text: '위험 지수는 주변 환경의 위험을 측정하며, 지역 홍수 방어 시설, 발화 원인, 공학적 점검을 평가하지 않는다. 노출 추정에는 균일한 IPCC Tier-1 바이오매스 밀도(150 tC/ha)를 사용하고, 375 m 해상도의 VIIRS는 식은 흔적이 아니라 진행 중인 열 이상을 감지한다.',
    },
    delays: { term: '지연', text: '날씨, GloFAS, FIRMS, USGS, EONET 데이터는 계속 갱신되지만 광학 아카이브 이미지 공개에는 몇 시간에서 이틀이 걸릴 수 있다.' },
  },

  /** Exactly what the English says, with the keeper named (Novus는); never 익명, 안심, 철저히 보호 */
  privacy: {
    where: { term: '서비스가 실행되는 곳', text: '궤도 계산과 지구본 렌더링은 브라우저에서 실행된다. Novus 엣지 경로(/api/analyze, /api/firms, /api/planetary, /api/insights)는 공개 위험·환경 데이터 피드를 통합한다.' },
    kept: {
      term: '남기는 것',
      text: '고정한 워치리스트 영역은 선택한 장소 이름, 반올림한 좌표, 반경, 스냅샷 점수를 선택적 Supabase RPC나 브라우저 저장소에 보관한다. 집계 사용량은 약 10 km 셀과 공유된 보기만 계산하며 IP 주소나 추적 쿠키는 수집하지 않는다.',
    },
    others: {
      term: '그 밖에 데이터를 받는 곳',
      text: '내장 데이터 조각이 대부분의 장소 이름을 오프라인으로 확인하고, 온라인 검색은 Open-Meteo, Photon, Nominatim에 질의한다. 이미지·위험 데이터 출처는 Planetary Computer, Element 84, NASA(GIBS, FIRMS, EONET), USGS, EUMETSAT, Copernicus CDSE이며 설정된 경우 Gemini나 Earth Engine도 이용한다.',
    },
    links: {
      term: '공유 링크',
      text: '상황 보고서나 통과를 공유할 때만 링크를 만든다. 링크를 가진 사람은 장소 이름, 약 1 km 단위로 반올림한 좌표, 공유된 통과나 요약을 볼 수 있다.',
    },
  },

  credits: {
    /** "msrishav-28, X @msrishav-28": the handle is the link */
    madeBy: { who: '만든 사람', text: (handle: string): AboutPart[] => ['X ', link(handle)] },
    support: { who: '후원', text: [link('Novus가 계속 무료일 수 있게 도와주세요 :)')] as AboutPart[] },
    monitoring: {
      who: '위험·기후 데이터',
      text: 'Open-Meteo 날씨·대기질, Copernicus GloFAS 홍수; NASA FIRMS VIIRS(NOAA-20/21); USGS 지진 위험; NASA EONET 사건.',
    },
    gibs: '이미지: NASA(미국 항공우주국)의 GIBS(EOSDIS의 일부). GOES는 NOAA(미국 해양대기청)와 CIRA, Himawari는 JMA(일본 기상청) 제공.',
    archives: {
      who: '아카이브',
      text: 'Microsoft Planetary Computer와 Element 84 Earth Search. Landsat의 15 m 밴드는 Copernicus Data Space Ecosystem에서 받았다.',
    },
    orbits: { who: '궤도', text: '궤도 요소는 CelesTrak, SGP4는 satellite.js.' },
    /** OpenStreetMap's attribution as its guidelines word it, in English */
    placeNames: { who: '장소 이름', text: 'komoot의 Photon. 지도 데이터 © OpenStreetMap contributors (ODbL).' },
    textures: { who: '지구 텍스처', text: 'Solar System Scope(CC BY 4.0), NASA Blue Marble과 Black Marble 기반.' },
    type: { who: '서체', text: 'Instrument의 Instrument Sans와 Serif, Evil Martians의 Martian Mono(SIL OFL).' },
  },

  keys: {
    search: '장소 검색',
    suggestions: '추천 목록 이동',
    choose: '선택',
    passes: '통과 넘기기',
    photos: '이전 / 다음 이미지',
    expand: '이미지 크게 보기',
    zoom: '확대 / 축소(크게 볼 때)',
    play: '다시 보기 재생 또는 일시정지',
    back: '뒤로 또는 닫기',
    help: '이 페이지',
  },
  /** As printed on Korean keyboards; the unlabelled space bar is 스페이스 */
  keyNames: { enter: 'Enter', space: '스페이스', esc: 'Esc' },

  builtBy: (handle: string): AboutPart[] => ['만든 사람 ', link(handle)],
  footerNote: '공개 궤도·지구 관측·환경 위험 원격 측정 데이터를 기반으로 한다. 이 센서들은 하나도 직접 운영하지 않는다.',
}
export default about
