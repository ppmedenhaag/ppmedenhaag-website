// Unlisted thank-you page for dr. Aisah Dahlan (kajian 5 December 2026): /id/pesan-untuk-ibu-aisah-dahlan/
// Indonesian only, not in the menu, sitemap or search (src/data/unlisted-pages.json), noindex.
// Page: src/pages/[locale]/pesan-untuk-ibu-aisah-dahlan.astro (id only) -> components/AisahDahlanTribute.astro.
//
// Photos: public/images/events/aisah-dahlan/aisah-dahlan-<NN>-<key>-<variant>, NN = order on the page (= lightbox and
// download number), variant = mobile.webp (800 w), desktop.webp (1600 w) and full.jpg (full resolution, metadata
// stripped: the download). The photographers' original files were removed from the repo (2026-12-12).
// Original file names: 01 IMG_7137, 02 IMG20261205112646, 03 CM108810, 04 IMG_7106, 05 IMG_7102, 06 IMG_7124, 07 IMG_7144,
// 08 CM108915, 09 CM108924, 10 IMG_7155, 11 CM108733, 12 IMG_7162, 13 IMG_7126, 14 IMG_7211, 15 CM108961, 16 CM108732,
// 17 CM108944, 18 IMG_7184, 19 IMG_6995.jpeg, 20 IMG_6974.jpeg. CM* = Sony camera, IMG_7*/IMG_69* = Canon,
// IMG2026* = phone (OPPO).
// New photo: add it to PHOTOS in page order and renumber; the component checks that each one is used exactly once.
// Messages: sent by attendees after the kajian (anonymous), kept as sent except for a few obvious typos (2026-12-12:
// dr.Aisah -> dr. Aisah, pengerahuan, Trima, Aisyah  dahlan, puda, ke taqwaannya; "dook" is kept: short for dokter). Originals: the session notes.

export const TRIBUTE_PATH = "/id/pesan-untuk-ibu-aisah-dahlan/";
export const TRIBUTE_ROUTE_KEY = "pesan-untuk-ibu-aisah-dahlan";
export const TRIBUTE_DIR = "images/events/aisah-dahlan";

/** Facts of the kajian, from src/content/event/id/kajian-dr-aisah-dahlan.md (keep them in step). */
export const EVENT = {
  page: "/id/event/kajian-dr-aisah-dahlan/",
  theme: "Perbedaan Otak Laki-laki dan Perempuan",
  speaker: "dr. Aisah Dahlan, MKM., CCHt., CI.",
  date: "Sabtu, 5 Desember 2026",
  hijri: "25 Jumadil Akhir 1448",
  time: "09:00 - 13:00 CET",
  timeNote: "Registrasi mulai pukul 08:00",
  organiser: "PPME Den Haag",
  partner: "Human Initiative Europe",
} as const;

export interface TributePhoto {
  id: string;
  alt: string;
}

/** Every photo, in the order of the page (= the order of the lightbox and the downloads). */
export const PHOTOS = {
  hero: { id: "aisah-dahlan-01-hero", alt: "dr. Aisah Dahlan tersenyum sambil memegang mikrofon, di depan layar presentasi" },
  hall: { id: "aisah-dahlan-02-hall", alt: "Ruang utama Masjid Al Hikmah dipenuhi jamaah pada Sabtu pagi" },
  desk: { id: "aisah-dahlan-03-desk", alt: "dr. Aisah Dahlan tersenyum di meja pengkaji, di depan banner PPME Den Haag" },
  screen: { id: "aisah-dahlan-04-screen", alt: "Jamaah menyimak kajian; di layar tertulis “Couple dan Keharmonisan Keluarga”" },
  pointing: { id: "aisah-dahlan-05-pointing", alt: "dr. Aisah Dahlan tersenyum dan menunjuk ke arah jamaah" },
  explaining: { id: "aisah-dahlan-06-explaining", alt: "dr. Aisah Dahlan menjelaskan materi dengan mikrofon di tangan" },
  seated: { id: "aisah-dahlan-07-seated", alt: "dr. Aisah Dahlan menyampaikan materi dari kursinya, diterangi cahaya hangat" },
  crowd: { id: "aisah-dahlan-08-crowd", alt: "dr. Aisah Dahlan berdiri di depan jamaah yang memenuhi ruangan" },
  banner: { id: "aisah-dahlan-09-banner", alt: "Meja pengkaji dan banner PPME Den Haag, dilihat dari tengah jamaah" },
  listening: { id: "aisah-dahlan-10-listening", alt: "Jamaah perempuan menyimak dengan saksama" },
  greeting2: { id: "aisah-dahlan-11-greeting-2", alt: "dr. Aisah Dahlan bersalaman dengan jamaah" },
  laughing: { id: "aisah-dahlan-12-laughing", alt: "Jamaah tertawa bersama selama kajian" },
  calligraphy: { id: "aisah-dahlan-13-calligraphy", alt: "Jamaah duduk di bawah kaligrafi Asmaul Husna, menyimak kajian" },
  question: { id: "aisah-dahlan-14-question", alt: "Seorang jamaah bertanya lewat mikrofon dalam sesi tanya jawab" },
  selfie: { id: "aisah-dahlan-15-selfie", alt: "dr. Aisah Dahlan berswafoto bersama jamaah" },
  greeting: { id: "aisah-dahlan-16-greeting", alt: "dr. Aisah Dahlan disambut hangat oleh jamaah" },
  full: { id: "aisah-dahlan-17-full", alt: "Masjid Al Hikmah penuh jamaah, dilihat dari depan" },
  gift: { id: "aisah-dahlan-18-gift", alt: "Penyerahan cendera mata kepada dr. Aisah Dahlan" },
  tpaTeachers: { id: "aisah-dahlan-19-tpa-teachers", alt: "dr. Aisah Dahlan bersama para guru TPA PPME Den Haag" },
  group: { id: "aisah-dahlan-20-group", alt: "Kegembiraan bersama panitia kajian" },
} satisfies Record<string, TributePhoto>;

export type PhotoKey = keyof typeof PHOTOS;

export interface Moment {
  photo: PhotoKey;
  message: string;
}

export interface Chapter {
  title: string;
  intro: string;
  moments: Moment[];
}

/** The 11 messages, each paired with a photo, in three chapters. */
export const CHAPTERS: Chapter[] = [
  {
    title: "Ilmu yang sampai ke hati",
    intro: "Tentang otak laki-laki dan otak perempuan, dijelaskan dengan bahasa yang sederhana dan selalu kembali kepada nilai-nilai Islam.",
    moments: [
      { photo: "desk", message: "MashaAllah jazakillah khayran katsiron untuk ilmunya dr Aisah🙏" },
      {
        photo: "screen",
        message:
          "Terima kasih kepada dr. Aisah Dahlan yg memberikan penerangan tentang otak perempuan & otak laki laki sangat membantu serta menambah pengetahuan saya.",
      },
      {
        photo: "pointing",
        message: "Alhamdulillah, terima kasih ibu Aisah Dahlan yang telah memberikan ceramah yang sangat menarik dan bermanfaat",
      },
      {
        photo: "explaining",
        message:
          "Terima kasih utk pembelajarannya, sangat membantu kami utk memahami pasangan. Penyampaian materinya sangat menarik & menyenangkan serta mudah dimengerti.",
      },
      { photo: "seated", message: "Sangat tercerahkan, terima kasih. Semoga Ibu sehat selalu." },
    ],
  },
  {
    title: "Tawa dan haru di ruangan",
    intro: "Ada yang tersenyum malu, ada yang tertawa lepas, ada yang pulang dengan pertanyaan baru.",
    moments: [
      {
        photo: "laughing",
        message:
          "Dengan penjelasan dr Aisah Dahlan sedikit banyak membantu saya setidaknya sedikit lebih pengertian kepada suami 🤭😬😁",
      },
      {
        photo: "calligraphy",
        message:
          "Jika lain kali hadir kembali di Belanda berharap kajiannya lebih mengena mengenai motivasi para pemuda penerus untuk makin kuat ketaqwaannya, istiqomah, sehat, bahagia dan tawadhu.",
      },
      {
        photo: "question",
        message: "Jazakumullah khoiru jaza atas ilmunya dan berharap untuk jumpa lagi dengan topik yang berbeda.",
      },
    ],
  },
  {
    title: "Sampai jumpa lagi, Ibu",
    intro: "Salam, pelukan dan swafoto sebelum pulang, dan satu harapan yang sama: semoga Ibu datang lagi.",
    moments: [
      { photo: "selfie", message: "Terima kasih ibu Aisah. Saya sangat berkesan, semoga datang lagi dengan tema yang berbeda." },
      {
        photo: "greeting",
        message: "Terima kasih untuk ibu Aisah Dahlan, semoga datang kembali ke Denhaag dengan Topik ceramah yang lainnya.",
      },
      {
        photo: "full",
        message: "Semoga makin sering kajian di Belanda ya dokter. Ke SGB juga dook kalau bisa. Sukses selalu dokter",
      },
    ],
  },
];

/** Swipeable strip between chapter 1 and 2. */
export const STRIP: PhotoKey[] = ["crowd", "banner", "listening", "greeting2"];

export const COPY = {
  title: "Terima kasih, Ibu Aisah",
  /** Link-preview card + <meta description>. */
  shareTitle: "Terima kasih, Ibu dr. Aisah Dahlan",
  description:
    "Pesan dan foto dari jamaah PPME Den Haag untuk dr. Aisah Dahlan, setelah kajian “Perbedaan Otak Laki-laki dan Perempuan” di Masjid Al Hikmah.",
  shareSubtitle: "Pesan dan kenangan dari jamaah PPME Den Haag",
  eyebrow: "Untuk Ibu dr. Aisah Dahlan",
  lead: "Pesan dan kenangan dari jamaah kajian “Perbedaan Otak Laki-laki dan Perempuan” di Masjid Al Hikmah, Den Haag.",
  date: "Sabtu, 5 Desember 2026 · 25 Jumadil Akhir 1448",
  scroll: "Scroll ke bawah",
  greeting: "Assalamu'alaikum warahmatullahi wabarakatuh, Ibu Aisah.",
  letter: [
    "Sabtu pagi itu, Masjid Al Hikmah penuh. Kajian Ibu dihadiri sekitar 300 jamaah yang antusias, duduk berdempetan sampai ke belakang ruangan untuk mendengarkan Ibu menjelaskan bagaimana otak laki-laki dan perempuan bekerja: dengan bahasa yang sederhana, dengan canda, dan selalu kembali kepada nilai-nilai Islam.",
    "Halaman ini kami buat khusus untuk Ibu: foto-foto dari hari itu, dan pesan-pesan yang dititipkan jamaah setelah kajian. Semoga menjadi kenang-kenangan kecil dari Den Haag.",
  ],
  facts: {
    title: "Tentang kajian ini",
    theme: "Tema",
    speaker: "Pengkaji",
    date: "Hari dan tanggal",
    time: "Waktu",
    place: "Tempat",
    organiser: "Penyelenggara",
    organiserJoin: "bersama",
    route: "Petunjuk arah",
    page: "Lihat halaman acara",
  },
  messageFrom: "Pesan jamaah",
  stripTitle: "Suasana pagi itu",
  stripHint: "Geser untuk melihat",
  closing: {
    arabic: "جَزَاكِ اللهُ خَيْرًا",
    title: "Jazakillahu khairan, Ibu.",
    text: "Terima kasih telah datang ke Den Haag dan berbagi ilmu dengan kami. Semoga Allah menjaga Ibu dan keluarga, menjadikan setiap ilmu yang Ibu sampaikan sebagai amal jariyah, dan mempertemukan kita kembali, insya Allah dengan tema yang berbeda.",
    regards: "Dengan hormat dan doa,",
    from: "Pengurus, panitia dan jamaah PPME Den Haag",
    partner: "bersama Human Initiative Europe",
  },
  tpaCaption: "Bersama para guru TPA PPME Den Haag",
  groupCaption: "Kegembiraan bersama panitia kajian",
  credit: "Foto: Ariyasa, Adi dan Ifa",
  gallery: {
    title: "Semua foto",
    text: "Ketuk foto untuk melihatnya lebih besar. Setiap foto dapat diunduh dalam ukuran penuh.",
  },
  ui: {
    open: "Lihat foto lebih besar",
    download: "Unduh foto ukuran penuh",
    downloadShort: "Unduh",
    close: "Tutup",
    prev: "Foto sebelumnya",
    next: "Foto berikutnya",
    zoom: "Perbesar",
  },
  /** Base of the download file names: <base>-01.jpg ... */
  fileBase: "ppme-denhaag-kajian-dr-aisah-dahlan",
} as const;
