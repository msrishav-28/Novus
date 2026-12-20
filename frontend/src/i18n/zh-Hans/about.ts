/**
 * Simplified Chinese copy for the About page (see docs/i18n/zh-Hans.md §1.1, §3.7, §3.8, §8): every heading,
 * paragraph, fact, credit and key.
 *
 * Why it reads this way: About is the owner talking plainly, so it is conversational written Mandarin, 我们 and 你,
 * short answers ("不能。"), never cuter than the results. The title, the lede, the section names, the three short
 * answers, the footer and the verdicts' longer words are the guide's final lines, word for word (这一切 / 如何*运作*。,
 * the accent on the verb). Radar 成像, it is never 拍下; a picture of any kind is 图像, an optical one 照片; "track" is
 * 追踪, never 跟踪. The privacy rows say what is kept and no more. Sentences join with nothing (sentenceGap ''), so the
 * catalog line `loaded` follows the CelesTrak paragraph directly. A number and its measure word or unit are tied with
 * U+00A0 (`7 天`, `10 m`); a year touches its Han (自2015年起). Credits keep every product, agency and person's name,
 * and OpenStreetMap's attribution is the form its Chinese guidelines give (© OpenStreetMap 贡献者).
 */
import type en from '../en/about'
import type { AboutPart, LinkPart } from '../en/about'
import { fmt } from '@shared/i18n/format'
import { accent, num, type Part, type Rich } from '@shared/i18n/parts'

const f = fmt('zh-Hans')
const NB = ' '

const link = (...parts: Part[]): LinkPart => ({ link: parts })

const about: typeof en = {
  bar: '关于',
  close: '关闭',
  sectionsLabel: '章节',
  title: [['这一切'], ['如何', accent('运作'), '。']] as Rich[],
  lede: '通过名称、坐标、边界框或 GeoJSON，在地球任意位置选择感兴趣区域。Novus 将实时多灾种环境遥测、卫星过境轨道几何和公开卫星影像结合起来，全部基于公开数据。',

  sections: {
    short: '简要说明',
    method: 'Novus 如何监测感兴趣区域',
    words: '标签的含义',
    accuracy: '限制与准确度',
    privacy: '隐私',
    credits: '致谢',
    keys: '键盘',
  },

  short: {
    live: {
      term: '是实时的吗？',
      text: '环境遥测持续更新：Open-Meteo 天气与空气质量、GloFAS 河流流量、NASA FIRMS 热点、USGS 地震和 NASA EONET 事件。光学卫星影像在拍摄后几小时到几天才会进入公开档案。',
    },
    seeMe: { term: '影像能分辨出哪些细节？', text: `公开的 Sentinel-2 光学影像分辨率为每像素 10${NB}m，Landsat 和 Sentinel-1 为 15–20${NB}m，因此无法分辨单个人或车辆。Novus 筛查半径为 10、25 或 50${NB}km 的区域环境状况，不用于监视。` },
    every: {
      term: '会跟踪哪些传感器和卫星？',
      text: 'CelesTrak 中约有 400 颗公开的成像、雷达、气象和载人航天卫星，此外还包括 NOAA-20 和 NOAA-21 上仍在运行的 VIIRS 热传感器。已于 2026 年退役的数据源（MODIS Terra 和 VIIRS S-NPP）不纳入；军事或私人任务的成像目标不公开。',
    },
  },

  method: {
    orbits: [
      '每个在轨物体都有一组公开的数字，用来描述它的轨道。',
      link('CelesTrak'),
      ` 根据美国太空军的追踪数据发布这些数字，我们每 6${NB}小时更新一次。`,
    ] as AboutPart[],
    /** Follows the paragraph above with no space between sentences; an empty catalog is its own sentence, never "0 个" */
    loaded: (count: number, stamp: string): AboutPart[] =>
      count > 0
        ? ['这个页面加载了 ', num(f.int(count)), `${NB}个在轨物体，获取于 `, num(stamp), '。']
        : ['这个页面加载的轨道目录获取于 ', num(stamp), '，里面没有在轨物体。'],
    sgp4: `Novus 使用 SGP4 推算每颗卫星过去 7${NB}天的轨迹，查找其飞越感兴趣区域的时段，同时评估火灾危险、GloFAS 洪水异常、Rothfusz 热应激、地表径流饱和度和天气尺度风暴气压。`,
    facts: {
      straightDown: {
        term: '垂直向下',
        text: `Sentinel-2 和 Landsat 垂直俯视地面上的一条成像带，宽度分别约为 290${NB}km 和 185${NB}km。你得在这条带里。`,
      },
      tilting: {
        term: '可转向相机',
        text: '不少商业卫星能倾斜 30° 至 45°。如果你在卫星够得着的范围内，我们就称之为“能对准这里”。',
      },
      daylight: { term: '日光', text: '普通相机需要阳光。天黑时的过境从不算作照片。' },
      radar: {
        term: '雷达',
        text: 'Sentinel-1 不需要阳光。它发出微波并记录回波，所以能穿透云层，也不受黑夜影响；成像时，视线偏向轨道的一侧。它的图像同样公开，所以我们也展示出来，用灰度呈现：亮处是粗糙的地面和建筑，暗处是平静的水面。',
      },
      weather: {
        term: '气象卫星',
        text: `有几颗悬在赤道上空，每 10${NB}分钟把半个地球扫描一遍。只要你在朝向它们的那半边地球上，每一帧里都有你。`,
      },
      observability: {
        term: '多云时优先采用 SAR',
        text: '当光学影像平均云量超过 40%（或没有无云的光学影像）时，Novus 不根据云层遮挡的影像作出判断，并在可观测性标记和证据包中提高 Sentinel-1 SAR 雷达的优先级。',
      },
      hazards: {
        term: '已核验的简报 [E1..E7]',
        text: '每份态势简报都会将陈述直接关联到经服务器核验的证据标记（[E1] 至 [E7]），涵盖危险评分、地表天气、空气质量、轨道覆盖、FIRMS 热点、IPCC Tier-1 暴露度和 GloFAS 河流流量。',
      },
    },
    archives:
      '影像来自 Microsoft Planetary Computer、Element 84 Earth Search、NASA GIBS 和 EUMETSAT Meteosat；边缘端点（/api/analyze、/api/firms、/api/planetary、/api/insights）汇总实时天气、空气质量、洪水、热异常和全球灾害数据流。',
    photoFacts: {
      touchUps: {
        term: '画面处理',
        text: 'Sentinel-2 和 Landsat 的照片会针对你的屏幕做色彩平衡、平滑和轻度锐化，整幅画面的处理方式完全相同。画面里没有添加或去掉任何东西。',
      },
      whichWayUp: {
        term: '哪边朝上',
        text: 'Sentinel-2 和 Landsat 的照片沿用图像库为这个地方划分的地图网格，所以北方可能偏离正上方几度。打开照片时，它的 N 箭头会准确标出北方。',
      },
    },
  },

  /** The guide's longer words (§3.7), said after each verdict's definition */
  verdictMore: {
    imaged: '我们展示的就是真实的图像。',
    likely: '照片还没有公开，或者因为云太多被丢弃了。',
    could: '它到底有没有对准过这里，没有办法知道。',
    overhead: '',
  },

  accuracy: {
    positions: {
      term: '精确位置',
      text: `公开的轨道数据精度在 1${NB}km 左右，而且每天都会漂移一点。时间可能差几秒。`,
    },
    secret: { term: '保密卫星', text: '轨道上最好的一些相机属于军方。它们不会出现在这里。' },
    clouds: {
      term: '云层',
      text: '许多光学过境拍到的只有云。Novus 会检查目标区域上方的 64×64 SCL/QA_PIXEL 云掩膜，并在云量超过 40% 时停止光学分析。',
    },
    screening: {
      term: '灾害筛查范围',
      text: '灾害指数衡量周边环境危险，不评估当地防洪设施、起火原因或工程检查。暴露度估算采用均匀的 IPCC Tier-1 生物量密度（150 tC/ha）；375 m 分辨率的 VIIRS 检测的是正在发生的热异常，而非已经冷却的火灾痕迹。',
    },
    delays: { term: '延迟', text: '天气、GloFAS、FIRMS、USGS 和 EONET 数据流持续更新，但光学档案影像块可能要几小时到两天才会发布。' },
  },

  /** Exactly what the English promises, no more and no less (§8) */
  privacy: {
    where: { term: '在哪里运行', text: '轨道计算和地球渲染在你的浏览器中运行；Novus 边缘路由（/api/analyze、/api/firms、/api/planetary、/api/insights）汇总开放的环境与灾害数据流。' },
    kept: {
      term: '我们保存什么',
      text: '固定在监测列表中的感兴趣区域会将所选地点标签、取整后的坐标、半径和快照评分保存在可选的 Supabase RPC 或浏览器存储中。汇总使用统计仅计算约 10 km 网格和分享的视图，不包含 IP 地址或跟踪 Cookie。',
    },
    others: {
      term: '还有谁能看到',
      text: '内置数据片段可离线解析大多数地名；在线搜索会查询 Open-Meteo、Photon 或 Nominatim。影像和灾害数据流会连接 Planetary Computer、Element 84、NASA（GIBS、FIRMS、EONET）、USGS、EUMETSAT、Copernicus CDSE，以及在配置后启用的 Gemini 或 Earth Engine。',
    },
    links: {
      term: '分享链接',
      text: `只在你分享时才会生成。任何拿到链接的人都能看到地名、一个精度约 1${NB}km 的位置，以及你选的那次过境。`,
    },
  },

  credits: {
    madeBy: { who: '制作', text: (handle: string): AboutPart[] => ['GitHub 上的 ', link(handle)] },
    support: { who: '支持', text: [link('帮 Novus 保持免费 :)')] as AboutPart[] },
    monitoring: {
      who: '灾害与气候',
      text: 'Open-Meteo 天气与空气质量、Copernicus GloFAS 洪水；NASA FIRMS VIIRS NOAA-20/21；USGS 地震灾害；NASA EONET。',
    },
    gibs: '图像来自 NASA 的 GIBS（EOSDIS 的一部分）。GOES 图像来自 NOAA 和 CIRA，Himawari 图像来自 JMA。',
    archives: {
      who: '图像库',
      text: `Microsoft Planetary Computer 和 Element 84 Earth Search；Landsat 的 15${NB}m 全色波段来自 Copernicus Data Space Ecosystem。`,
    },
    orbits: { who: '轨道', text: '轨道根数来自 CelesTrak。SGP4 由 satellite.js 实现。' },
    placeNames: { who: '地名', text: 'Photon，由 komoot 开发。地图数据 © OpenStreetMap 贡献者（ODbL）。' },
    textures: { who: '地球纹理', text: 'Solar System Scope（CC BY 4.0），基于 NASA 的 Blue Marble 和 Black Marble。' },
    type: { who: '字体', text: 'Instrument Sans 和 Instrument Serif 由 Instrument 设计，Martian Mono 由 Evil Martians 设计（SIL OFL）。' },
  },

  keys: {
    search: '搜索地点',
    suggestions: '在候选地点之间移动',
    choose: '选择',
    passes: '逐一查看过境',
    photos: '上一张 / 下一张图像',
    expand: '查看大图',
    zoom: '缩放（查看大图时）',
    play: '播放或暂停回放',
    back: '返回或关闭',
    help: '这个页面',
  },
  /** Chinese keyboards print Enter and Esc; the space bar is called 空格 */
  keyNames: { enter: 'Enter', space: '空格', esc: 'Esc' },

  builtBy: (handle: string): AboutPart[] => ['由 ', link(handle), ' 在 GitHub 制作'],
  footerNote: '基于公开的轨道、地球观测和灾害遥测数据构建。我们不运营其中任何传感器。',
}
export default about
