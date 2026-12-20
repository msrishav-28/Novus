/**
 * Indonesian copy for the About page ("Cara kerjanya", src/ui/pages/AboutPage.tsx; see src/i18n/en/about.ts, and
 * docs/i18n/id.md §3.9, which gives most lines here word for word and is the authority on every one).
 *
 * Why it reads this way: the answers are ours (*kami*, never *kita*) and speak to one reader (*kamu / -mu*); the
 * questions are the reader's own, so they use *-ku* (*Bisakah satelit melihatku?*). The privacy rows say exactly what
 * the English says and promise nothing more (*area selebar sekitar 10 km*, never *sel* or `~`). *foto* only where the
 * item is certainly a Sentinel-2 or Landsat photograph (the delay, touch-up, north-up and cloud rows); anything that
 * can be radar, a mosaic or a geostationary frame is *citra*. Satellites get no pronoun: *-nya* on a noun, *satelit
 * ini*. Numbers written into the text keep a no-break space before their unit (*10 m*); the loaded count and the
 * fetch stamp arrive as mono parts, the count grouped by fmt('id') (*16.893*), the stamp kept as it is.
 */
import type en from '../en/about'
import type { AboutPart, LinkPart } from '../en/about'
import { fmt } from '@shared/i18n/format'
import { accent, num, type Part, type Rich } from '@shared/i18n/parts'

const f = fmt('id')

const link = (...parts: Part[]): LinkPart => ({ link: parts })

const about: typeof en = {
  bar: 'Tentang',
  close: 'Tutup',
  sectionsLabel: 'Bagian',
  /** "Cara / *kerjanya*." (id.md §3.9): the accent on the word that means "works", the full stop outside it */
  title: [['Cara'], [accent('kerjanya'), '.']] as Rich[],
  lede: 'Pilih area minat di mana saja di Bumi berdasarkan nama, koordinat, kotak pembatas, atau GeoJSON. Novus memadukan telemetri lingkungan multi-bahaya terkini, geometri lintasan orbit, dan citra satelit publik, semuanya dari data terbuka.',

  sections: {
    short: 'Versi singkat',
    method: 'Cara Novus memantau area',
    words: 'Arti label',
    accuracy: 'Batasan dan akurasi',
    privacy: 'Privasi',
    credits: 'Kredit',
    keys: 'Papan ketik',
  },

  short: {
    live: {
      term: 'Data apa yang diperbarui langsung?',
      text: 'Telemetri lingkungan terus diperbarui: cuaca, kualitas udara, dan debit sungai dari Open-Meteo dan GloFAS; titik panas termal dari NASA FIRMS; gempa bumi dari USGS; serta peristiwa NASA EONET. Citra satelit optik baru masuk ke arsip publik beberapa jam hingga beberapa hari setelah direkam.',
    },
    seeMe: {
      term: 'Apa yang bisa dikenali dari citra?',
      text: 'Citra optik publik Sentinel-2 memiliki resolusi 10 m per piksel, sedangkan Landsat dan Sentinel-1 15–20 m. Karena itu, orang atau kendaraan tidak dapat dikenali satu per satu. Novus memeriksa area 10, 25, atau 50 km untuk kondisi lingkungan, bukan untuk pengawasan.',
    },
    every: {
      term: 'Sensor dan satelit apa yang dilacak?',
      text: 'Sekitar 400 satelit pencitraan, radar, cuaca, dan berawak yang tersedia untuk publik dari CelesTrak, serta sensor termal VIIRS aktif NOAA-20 dan NOAA-21. Sumber data yang dihentikan pada 2026 (MODIS Terra dan VIIRS S-NPP) tidak disertakan; sasaran penugasan militer atau swasta juga tidak tersedia untuk publik.',
    },
  },

  method: {
    /** The link stays on CelesTrak's name; US Space Force is a name and stays */
    orbits: [
      'Setiap objek di orbit punya sekumpulan angka publik yang menggambarkan jalurnya. ',
      link('CelesTrak'),
      ' memublikasikannya dari data pelacakan US Space Force, dan kami mengambil salinan terbarunya setiap enam jam.',
    ] as AboutPart[],
    /** "Halaman ini memuat 16.893 objek, yang diambil pada 2026-11-08 03:34Z." (one noun form for any count) */
    loaded: (count: number, stamp: string): AboutPart[] => [
      'Halaman ini memuat ',
      num(f.int(count)),
      ' objek, yang diambil pada ',
      num(stamp),
      '.',
    ],
    sgp4: 'Novus mempropagasikan orbit setiap satelit dengan SGP4 selama tujuh hari terakhir untuk menemukan lintasan di atas area minatmu. Bersamaan dengan itu, Novus menilai bahaya kebakaran hutan, anomali banjir GloFAS, stres panas menurut Rothfusz, kejenuhan limpasan permukaan, dan tekanan badai sinoptik.',
    facts: {
      straightDown: {
        term: 'Lurus ke bawah',
        text: 'Sentinel-2 dan Landsat menghadap lurus ke bawah pada jalur permukaan selebar sekitar 290 km untuk Sentinel-2 dan 185 km untuk Landsat. Area minat harus berada di dalam jalur itu.',
      },
      /** Quotes the could verdict's title as the results show it (id.md §3.7) */
      tilting: {
        term: 'Kamera yang bisa dimiringkan',
        text: 'Sensor optik komersial dapat berputar 30 hingga 45 derajat dari jalurnya. Jika suatu area berada dalam jangkauan, Novus menandai lintasan itu “mungkin bisa mengarah ke sini”.',
      },
      daylight: {
        term: 'Siang hari',
        text: 'Kamera optik membutuhkan sinar matahari. Lintasan malam tidak pernah menghasilkan citra yang terlihat.',
      },
      /** Radar is never *foto* (id.md §4.1) */
      radar: {
        term: 'Radar',
        text: 'Sentinel-1 membawa radar apertur sintetis pita-C yang memancarkan gelombang mikro dan merekam hambur baliknya, menembus awan maupun kegelapan. Medan kasar dan struktur tampak terang; air tenang tampak gelap.',
      },
      weather: {
        term: 'Satelit cuaca',
        text: 'Imager geostasioner berada di atas khatulistiwa dan memindai satu belahan Bumi setiap 10 hingga 30 menit. Area minatmu mendapat cakupan cuaca berkelanjutan saat elevasinya melebihi 5 derajat.',
      },
      observability: {
        term: 'Prioritas SAR saat tertutup awan',
        text: 'Saat rata-rata tutupan awan optik melebihi 40% (atau tidak ada citra optik yang cerah), Novus tidak membuat klaim yang tertutup awan dan menaikkan prioritas radar SAR Sentinel-1 pada lencana keteramatan dan bundel bukti.',
      },
      hazards: {
        term: 'Ringkasan terverifikasi [E1..E7]',
        text: 'Setiap ringkasan situasi menghubungkan klaim langsung ke lencana bukti yang diverifikasi server ([E1] hingga [E7]), mencakup skor bahaya, cuaca permukaan, kualitas udara, cakupan orbit, titik panas termal FIRMS, paparan IPCC Tier-1, dan debit sungai GloFAS.',
      },
    },
    archives:
      'Citra berasal dari Microsoft Planetary Computer, Element 84 Earth Search, NASA GIBS, dan EUMETSAT Meteosat. Endpoint edge (/api/analyze, /api/firms, /api/planetary, /api/insights) menggabungkan data langsung tentang cuaca, kualitas udara, banjir, panas, dan bahaya global.',
    photoFacts: {
      touchUps: {
        term: 'Sentuhan akhir',
        text: 'Adegan Sentinel-2 dan Landsat diseimbangkan warnanya, dihaluskan, dan sedikit dipertajam untuk ditampilkan, dengan cara yang seragam di setiap ubin. Tidak ada yang ditambahkan atau dihilangkan.',
      },
      /** The photo viewer's north arrow is labelled U (*utara*): "panah U-nya" */
      whichWayUp: {
        term: 'Arah atas',
        text: 'Potongan Sentinel-2 dan Landsat mempertahankan grid peta UTM arsip untuk lokasinya, sehingga utara bisa miring beberapa derajat dari arah vertikal. Panah U menunjukkan arah utara sebenarnya.',
      },
    },
  },

  /** After each verdict's definition, as the next sentence (id.md §3.7) */
  verdictMore: {
    imaged: 'Jika kami menampilkannya, itulah citra aslinya.',
    likely: 'Citranya belum dipublikasikan, atau dibuang karena tertutup awan.',
    could: 'Tidak ada cara untuk tahu apakah kamera itu benar-benar melihat ke sini.',
    overhead: '',
  },

  accuracy: {
    positions: {
      term: 'Posisi persis',
      text: 'Elemen orbit publik akurat hingga sekitar satu kilometer dan bergeser sedikit setiap hari, sehingga waktu lintasan yang diprediksi dapat berubah beberapa detik.',
    },
    secret: { term: 'Aset swasta dan militer', text: 'Penugasan pencitraan komersial beresolusi tinggi dan wahana antariksa rahasia tidak muncul di arsip terbuka.' },
    clouds: {
      term: 'Awan',
      text: 'Banyak lintasan optik hanya menangkap awan. Novus memeriksa mask SCL/QA_PIXEL 64×64 pada area sasaran dan tidak membuat penilaian optik jika tutupan awan melebihi 40%.',
    },
    screening: {
      term: 'Cakupan penyaringan bahaya',
      text: 'Indeks bahaya mengukur ancaman lingkungan sekitar, bukan pertahanan banjir setempat, pemicu kebakaran, atau inspeksi teknik. Perkiraan paparan menggunakan kepadatan biomassa IPCC Tier-1 yang seragam (150 tC/ha), sedangkan VIIRS beresolusi 375 m mendeteksi anomali panas aktif, bukan bekas panas yang telah dingin.',
    },
    delays: { term: 'Keterlambatan', text: 'Data cuaca, GloFAS, FIRMS, USGS, dan EONET terus diperbarui, tetapi publikasi citra optik arsip dapat memerlukan beberapa jam hingga dua hari.' },
  },

  /** Exactly the English, no more and no less (id.md §3.9) */
  privacy: {
    where: { term: 'Tempat layanan berjalan', text: 'Perhitungan orbit dan perenderan globe berjalan di browser; endpoint edge Novus (/api/analyze, /api/firms, /api/planetary, /api/insights) menggabungkan sumber bahaya dan lingkungan terbuka.' },
    kept: {
      term: 'Yang kami simpan',
      text: 'Area Watchlist yang disematkan menyimpan label tempat pilihanmu, koordinat yang dibulatkan, radius, dan skor snapshot melalui RPC Supabase opsional atau penyimpanan browser. Hitungan penggunaan agregat hanya menghitung sel sekitar 10 km dan tampilan bersama, tanpa alamat IP atau cookie pelacak.',
    },
    others: {
      term: 'Siapa lagi yang menerima data',
      text: 'Fragmen data bawaan menyelesaikan sebagian besar nama tempat secara offline; pencarian online meminta data dari Open-Meteo, Photon, atau Nominatim. Sumber citra dan bahaya terhubung ke Planetary Computer, Element 84, NASA (GIBS, FIRMS, EONET), USGS, EUMETSAT, Copernicus CDSE, serta Gemini atau Earth Engine jika dikonfigurasi.',
    },
    links: {
      term: 'Tautan berbagi',
      text: 'Tautan hanya dibuat saat kamu membagikan ringkasan atau lintasan. Siapa pun yang memilikinya dapat melihat nama tempat, koordinat yang dibulatkan ke sekitar 1 km, serta lintasan atau ringkasan yang dibagikan.',
    },
  },

  /** Product, agency, licence and people's names as they are; OpenStreetMap's own Indonesian attribution */
  credits: {
    madeBy: { who: 'Dibuat oleh', text: (handle: string): AboutPart[] => ['', link(handle), ' di X'] },
    support: { who: 'Dukungan', text: [link('Bantu Novus tetap gratis :)')] as AboutPart[] },
    monitoring: {
      who: 'Bahaya dan iklim',
      text: 'Cuaca dan kualitas udara Open-Meteo, serta banjir Copernicus GloFAS; NASA FIRMS VIIRS dari NOAA-20/21; Bahaya Gempa USGS; peristiwa NASA EONET.',
    },
    gibs: 'Citra dari GIBS milik NASA, bagian dari EOSDIS. GOES melalui NOAA dan CIRA, Himawari melalui JMA.',
    archives: {
      who: 'Arsip',
      text: 'Microsoft Planetary Computer dan Element 84 Earth Search; kanal 15 m Landsat dari Copernicus Data Space Ecosystem.',
    },
    orbits: { who: 'Orbit', text: 'Elemen orbit dari CelesTrak. SGP4 oleh satellite.js.' },
    placeNames: { who: 'Nama tempat', text: 'Photon oleh komoot. Data peta © kontributor OpenStreetMap (ODbL).' },
    textures: { who: 'Tekstur Bumi', text: 'Solar System Scope (CC BY 4.0), dari NASA Blue Marble dan Black Marble.' },
    type: { who: 'Jenis huruf', text: 'Instrument Sans dan Serif oleh Instrument, Martian Mono oleh Evil Martians (SIL OFL).' },
  },

  keys: {
    search: 'Cari tempat',
    suggestions: 'Pindah di antara saran',
    choose: 'Pilih',
    passes: 'Telusuri lintasan',
    photos: 'Citra sebelumnya / berikutnya',
    expand: 'Perbesar citra',
    zoom: 'Perbesar/perkecil di penampil',
    play: 'Putar atau jeda tayangan ulang',
    back: 'Kembali, atau tutup',
    help: 'Halaman ini',
  },
  /** The names printed on Indonesian keyboards' caps */
  keyNames: { enter: 'Enter', space: 'Spasi', esc: 'Esc' },

  builtBy: (handle: string): AboutPart[] => ['Dibuat oleh ', link(handle)],
  footerNote: 'Berbasis data orbit, observasi Bumi, dan telemetri bahaya publik. Kami tidak mengoperasikan satu pun sensor ini.',
}

export default about
