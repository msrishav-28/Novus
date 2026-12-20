/**
 * Vietnamese copy for the About page (see src/i18n/en/about.ts; docs/i18n/vi.md §3.9 is the authority).
 *
 * Why it reads this way: the English is the owner's, short and conversational, so the Vietnamese is plain spoken-
 * standard prose: *bạn* for the reader, *chúng tôi* for us, and *tôi* in the reader's own questions (*Vệ tinh có thấy
 * tôi không?*). No particles, no *quý vị*, no apology. The verdicts are quoted in their own words (*“có thể đã hướng
 * về đây”*). The north arrow is B (*bắc*), as on the photo. Privacy says exactly what the English says, no more and no
 * less: *một vùng rộng khoảng 10 km*, never "anonymous" or "100%". Product, agency, licence and people's names stay as
 * they are; OpenStreetMap's credit takes the project's own Vietnamese wording.
 */
import type en from '../en/about'
import type { AboutPart, LinkPart } from '../en/about'
import { fmt } from '@shared/i18n/format'
import { accent, num, type Part, type Rich } from '@shared/i18n/parts'

const f = fmt('vi')

const link = (...parts: Part[]): LinkPart => ({ link: parts })

const about: typeof en = {
  bar: 'Giới thiệu',
  close: 'Đóng',
  sectionsLabel: 'Các mục',
  title: [['Cách'], [accent('hoạt động'), '.']] as Rich[],
  lede: 'Chọn một khu vực quan tâm bất kỳ trên Trái Đất bằng tên, tọa độ, khung giới hạn hoặc GeoJSON. Novus kết hợp dữ liệu đo đạc môi trường đa hiểm họa theo thời gian thực, hình học quỹ đạo vệ tinh và ảnh vệ tinh công khai, tất cả đều dựa trên dữ liệu mở.',

  sections: {
    short: 'Nói ngắn gọn',
    method: 'Novus giám sát một khu vực thế nào',
    words: 'Ý nghĩa các nhãn',
    accuracy: 'Giới hạn và độ chính xác',
    privacy: 'Quyền riêng tư',
    credits: 'Ghi công',
    keys: 'Bàn phím',
  },

  short: {
    live: {
      term: 'Có phải trực tiếp không?',
      text: 'Dữ liệu đo đạc môi trường được cập nhật liên tục: thời tiết và chất lượng không khí từ Open-Meteo, lưu lượng sông từ GloFAS, điểm nóng nhiệt từ NASA FIRMS, động đất từ USGS và sự kiện từ NASA EONET. Ảnh vệ tinh quang học được đưa vào kho công khai sau khi chụp từ vài giờ đến vài ngày.',
    },
    seeMe: {
      term: 'Ảnh có thể phân giải đến mức nào?',
      text: 'Ảnh quang học công khai Sentinel-2 có độ phân giải 10 m mỗi điểm ảnh, còn Landsat và Sentinel-1 là 15–20 m, nên không thể nhận ra từng người hay phương tiện. Novus sàng lọc các khu vực bán kính 10, 25 hoặc 50 km về điều kiện môi trường, không nhằm giám sát.',
    },
    every: {
      term: 'Những vệ tinh và cảm biến nào được theo dõi?',
      text: 'Khoảng 400 vệ tinh công khai thuộc nhóm chụp ảnh, radar, khí tượng và có người lái từ CelesTrak, cùng các cảm biến nhiệt VIIRS đang hoạt động trên NOAA-20 và NOAA-21. Các nguồn đã ngừng hoạt động năm 2026 (MODIS Terra và VIIRS S-NPP) được loại bỏ; mục tiêu của nhiệm vụ quân sự hoặc tư nhân không được công khai.',
    },
  },

  method: {
    orbits: [
      'Mọi vật thể trên quỹ đạo đều có một bộ số công khai mô tả đường đi của nó. ',
      link('CelesTrak'),
      ' công bố các bộ số này từ dữ liệu theo dõi của Lực lượng Không gian Hoa Kỳ, và cứ sáu giờ chúng tôi lại lấy một bản mới.',
    ] as AboutPart[],
    loaded: (count: number, stamp: string): AboutPart[] => ['Trang này đã tải ', num(f.int(count)), ' vật thể, lấy lúc ', num(stamp), '.'],
    sgp4: 'Novus tính toán quỹ đạo từng vệ tinh bằng SGP4 trong bảy ngày gần nhất để tìm các lượt bay qua khu vực bạn quan tâm, đồng thời đánh giá nguy cơ cháy rừng, bất thường lũ lụt GloFAS, căng thẳng nhiệt Rothfusz, độ bão hòa dòng chảy mặt và áp suất bão quy mô synoptic.',
    facts: {
      straightDown: {
        term: 'Nhìn thẳng xuống',
        text: 'Sentinel-2 và Landsat nhìn thẳng xuống một dải mặt đất, rộng khoảng 290 km với Sentinel-2 và 185 km với Landsat. Bạn phải ở trong dải đó.',
      },
      tilting: {
        term: 'Camera nghiêng được',
        text: 'Nhiều vệ tinh thương mại có thể nghiêng 30 đến 45 độ. Nếu bạn ở trong tầm với, chúng tôi gọi đó là “có thể đã hướng về đây”.',
      },
      daylight: {
        term: 'Ban ngày',
        text: 'Camera thường cần ánh sáng Mặt Trời. Một lượt bay trong bóng tối không bao giờ được tính là có ảnh chụp.',
      },
      radar: {
        term: 'Radar',
        text: 'Sentinel-1 không cần Mặt Trời. Vệ tinh phát sóng vi ba và ghi lại sóng phản xạ, nhìn chếch sang một bên đường bay, nên thấy được xuyên mây và cả vào ban đêm. Ảnh của Sentinel-1 cũng công khai, nên chúng tôi hiển thị chúng dưới dạng ảnh xám: chỗ sáng là đất gồ ghề và nhà cửa, chỗ tối là mặt nước lặng.',
      },
      weather: {
        term: 'Vệ tinh khí tượng',
        text: 'Một vài vệ tinh đứng yên trên xích đạo và quan sát nửa hành tinh mỗi 10 phút. Nếu bạn ở phía Trái Đất mà chúng nhìn thấy, bạn có mặt trong mọi khung hình.',
      },
      observability: {
        term: 'Ưu tiên SAR khi nhiều mây',
        text: 'Khi độ che phủ mây trung bình của ảnh quang học vượt 40% (hoặc không có ảnh quang học trời quang), Novus không đưa ra nhận định từ ảnh bị mây che khuất và nâng mức ưu tiên radar SAR Sentinel-1 trong huy hiệu khả năng quan sát và bộ bằng chứng.',
      },
      hazards: {
        term: 'Bản tin đã xác minh [E1..E7]',
        text: 'Mỗi bản tin tình hình liên kết trực tiếp các nhận định với huy hiệu bằng chứng đã được máy chủ xác minh ([E1] đến [E7]), bao gồm điểm nguy cơ, thời tiết gần mặt đất, chất lượng không khí, độ phủ quỹ đạo, điểm nóng nhiệt FIRMS, mức phơi nhiễm IPCC Tier-1 và lưu lượng sông GloFAS.',
      },
    },
    archives:
      'Ảnh đến từ Microsoft Planetary Computer, Element 84 Earth Search, NASA GIBS và EUMETSAT Meteosat; các endpoint biên (/api/analyze, /api/firms, /api/planetary, /api/insights) hợp nhất luồng trực tiếp về thời tiết, chất lượng không khí, lũ lụt, nhiệt và nguy cơ toàn cầu.',
    photoFacts: {
      touchUps: {
        term: 'Chỉnh sửa ảnh',
        text: 'Ảnh Sentinel-2 và Landsat được cân bằng màu, làm mịn và làm nét nhẹ cho màn hình của bạn, theo cùng một cách trên toàn bức ảnh. Không có gì được thêm vào hay xóa đi.',
      },
      whichWayUp: {
        term: 'Đâu là phía bắc',
        text: 'Ảnh Sentinel-2 và Landsat giữ nguyên lưới bản đồ của kho lưu trữ cho nơi bạn chọn, nên hướng bắc có thể lệch vài độ so với phía trên. Khi bạn mở một bức ảnh, mũi tên B cho thấy chính xác hướng bắc ở đâu.',
      },
    },
  },

  verdictMore: {
    imaged: 'Nếu chúng tôi hiển thị, đó là ảnh thật.',
    likely: 'Ảnh chưa được công khai, hoặc đã bị loại vì nhiều mây.',
    could: 'Không có cách nào biết camera có thật sự làm vậy hay không.',
    overhead: '',
  },

  accuracy: {
    positions: {
      term: 'Vị trí chính xác',
      text: 'Dữ liệu quỹ đạo công khai chính xác đến khoảng 1 km và lệch dần một chút mỗi ngày. Thời gian có thể sai vài giây.',
    },
    secret: { term: 'Vệ tinh bí mật', text: 'Một số camera tốt nhất trên quỹ đạo thuộc về quân đội. Chúng không xuất hiện ở đây.' },
    clouds: {
      term: 'Mây',
      text: 'Nhiều lượt chụp quang học chỉ ghi lại mây. Novus kiểm tra mặt nạ SCL/QA_PIXEL 64×64 trên khu vực mục tiêu và ngừng phân tích quang học khi độ che phủ mây vượt 40%.',
    },
    screening: {
      term: 'Phạm vi sàng lọc nguy cơ',
      text: 'Các chỉ số nguy cơ đo mức nguy hiểm môi trường xung quanh, không đánh giá công trình phòng chống lũ tại địa phương, nguyên nhân gây cháy hay kiểm định kỹ thuật. Ước tính phơi nhiễm dùng mật độ sinh khối IPCC Tier-1 đồng nhất (150 tC/ha), còn VIIRS 375 m phát hiện bất thường nhiệt đang hoạt động chứ không phát hiện vết tích đã nguội.',
    },
    delays: { term: 'Độ trễ', text: 'Các luồng thời tiết, GloFAS, FIRMS, USGS và EONET được cập nhật liên tục, nhưng ô ảnh quang học trong kho có thể mất từ vài giờ đến hai ngày mới được công bố.' },
  },

  privacy: {
    where: { term: 'Chạy ở đâu', text: 'Việc tính toán quỹ đạo và dựng hình địa cầu diễn ra trong trình duyệt của bạn; các tuyến biên Novus (/api/analyze, /api/firms, /api/planetary, /api/insights) tổng hợp luồng dữ liệu môi trường và nguy cơ mở.' },
    kept: {
      term: 'Chúng tôi lưu gì',
      text: 'Các khu vực quan tâm được ghim trong Danh sách theo dõi lưu nhãn địa điểm bạn chọn, tọa độ đã làm tròn, bán kính và điểm số tại thời điểm đó trong RPC Supabase tùy chọn hoặc bộ nhớ trình duyệt. Thống kê sử dụng tổng hợp chỉ đếm ô khoảng 10 km và lượt xem được chia sẻ, không có địa chỉ IP hay cookie theo dõi.',
    },
    others: {
      term: 'Ai khác thấy được',
      text: 'Các mẩu dữ liệu tích hợp xử lý ngoại tuyến phần lớn tên địa điểm; tìm kiếm trực tuyến truy vấn Open-Meteo, Photon hoặc Nominatim. Ảnh và luồng nguy cơ kết nối tới Planetary Computer, Element 84, NASA (GIBS, FIRMS, EONET), USGS, EUMETSAT, Copernicus CDSE và Gemini hoặc Earth Engine nếu được cấu hình.',
    },
    links: {
      term: 'Liên kết chia sẻ',
      text: 'Chỉ được tạo khi bạn chia sẻ. Ai có liên kết sẽ thấy tên địa điểm, một điểm được làm tròn đến khoảng 1 km, và lượt bay bạn đã chọn.',
    },
  },

  credits: {
    madeBy: { who: 'Thực hiện', text: (handle: string): AboutPart[] => ['', link(handle), ' trên GitHub'] },
    support: { who: 'Ủng hộ', text: [link('Hãy giúp Novus luôn miễn phí :)')] as AboutPart[] },
    monitoring: {
      who: 'Nguy cơ và khí hậu',
      text: 'Thời tiết và chất lượng không khí Open-Meteo, lũ lụt Copernicus GloFAS; NASA FIRMS VIIRS NOAA-20/21; nguy cơ động đất USGS; NASA EONET.',
    },
    gibs: 'Ảnh từ GIBS của NASA, thuộc EOSDIS. GOES qua NOAA và CIRA, Himawari qua JMA.',
    archives: {
      who: 'Kho lưu trữ',
      text: 'Microsoft Planetary Computer và Element 84 Earth Search; kênh 15 m của Landsat từ Copernicus Data Space Ecosystem.',
    },
    orbits: { who: 'Quỹ đạo', text: 'Bộ tham số quỹ đạo từ CelesTrak. SGP4 do satellite.js cung cấp.' },
    placeNames: { who: 'Tên địa điểm', text: 'Photon của komoot. Dữ liệu bản đồ © Những người đóng góp OpenStreetMap (ODbL).' },
    textures: { who: 'Bề mặt Trái Đất', text: 'Solar System Scope (CC BY 4.0), từ NASA Blue Marble và Black Marble.' },
    // Honest labelling: a Vietnamese page sets every letter in these faces, none in the brand's (src/styles/scripts.css).
    type: { who: 'Phông chữ', text: 'Noto Sans và Noto Serif Display của Google, JetBrains Mono của JetBrains (SIL OFL).' },
  },

  keys: {
    search: 'Tìm một địa điểm',
    suggestions: 'Di chuyển giữa các gợi ý',
    choose: 'Chọn',
    passes: 'Chuyển giữa các lượt bay',
    photos: 'Ảnh trước / tiếp theo',
    expand: 'Phóng to ảnh',
    zoom: 'Thu phóng (khi đã phóng to)',
    play: 'Phát hoặc tạm dừng phát lại',
    back: 'Quay lại, hoặc đóng',
    help: 'Trang này',
  },
  /** As Vietnamese keyboards print them (US layout) */
  keyNames: { enter: 'Enter', space: 'Space', esc: 'Esc' },

  builtBy: (handle: string): AboutPart[] => ['Do ', link(handle), ' thực hiện trên GitHub'],
  footerNote: 'Xây dựng trên dữ liệu quỹ đạo, quan sát Trái Đất và đo đạc nguy cơ công khai. Chúng tôi không vận hành bất kỳ cảm biến nào trong số này.',
}

export default about
