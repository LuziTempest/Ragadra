import type { Jenis, Mulai } from "./types";

export type Satuan = "kali" | "detik" | "menit";
export interface Step {
  nama: string;
  set: number;
  n: number;
  satuan: Satuan;
  /** Jeda antar set, detik. Untuk jogging: lama jalan kaki. */
  jeda: number;
  sisi?: boolean;
}
export interface Latihan {
  id: string;
  nama: string;
  cara: string[];
  tangga: Step[];
  mulai: Record<Mulai, number>;
  /** true = tidak pernah melompati anak tangga (kardio). */
  bertahap?: boolean;
  /** Jumlah sesi "pas" sebelum naik. Bawaan 1. */
  sesi?: number;
  /** Pengali menit aerobik setara sedang. 0 = tidak dihitung. */
  aerobik?: number;
}

const t = (nama: string, satuan: Satuan, jeda: number, rows: [number, number][], sisi = false): Step[] =>
  rows.map(([set, n]) => ({ nama, set, n, satuan, jeda, sisi }));
const m = (pelan: number, daftar: number, terbiasa: number) => ({ pelan, daftar, terbiasa });

const daftar: Latihan[] = [
  {
    id: "pushup", nama: "Push-up", mulai: m(0, 4, 7),
    cara: ["Tangan sedikit lebih lebar dari bahu, badan lurus dari kepala ke tumit.", "Turun sampai dada dekat lantai, siku kira-kira 45 derajat dari badan.", "Kencangkan perut dan bokong supaya pinggang tidak turun."],
    tangga: [
      ...t("Push-up tangan di meja", "kali", 60, [[2, 8], [2, 12]]),
      ...t("Push-up lutut", "kali", 60, [[3, 8], [3, 12]]),
      ...t("Push-up", "kali", 60, [[2, 10], [2, 12], [3, 10], [3, 12], [3, 15]]),
      ...t("Push-up turun 3 detik", "kali", 75, [[3, 8], [3, 10], [3, 12]]),
      ...t("Diamond push-up", "kali", 75, [[3, 8], [3, 10], [3, 12]]),
      ...t("Archer push-up", "kali", 90, [[3, 4], [3, 6], [3, 8]], true),
    ],
  },
  {
    id: "squat", nama: "Squat", mulai: m(0, 2, 5),
    cara: ["Kaki selebar bahu, ujung kaki sedikit keluar.", "Dorong pinggul ke belakang seperti mau duduk, dada tetap tegak.", "Lutut mengikuti arah jari kaki, tumit tetap menempel."],
    tangga: [
      ...t("Squat ke kursi", "kali", 60, [[2, 8], [2, 12]]),
      ...t("Squat", "kali", 60, [[2, 10], [2, 12], [3, 10], [3, 12], [3, 15]]),
      ...t("Squat tahan 2 detik", "kali", 60, [[3, 10], [3, 12], [3, 15]]),
      ...t("Jump squat", "kali", 75, [[3, 8], [3, 10], [3, 12]]),
    ],
  },
  {
    id: "jack", nama: "Jumping jack", mulai: m(0, 2, 4), bertahap: true,
    cara: ["Lompat buka kaki sambil mengangkat tangan ke atas kepala.", "Mendarat pelan di bagian depan telapak kaki, lutut sedikit ditekuk."],
    tangga: [
      ...t("Step jack tanpa lompat", "kali", 45, [[2, 20]]),
      ...t("Jumping jack", "kali", 45, [[2, 20], [2, 25], [2, 30], [3, 25], [3, 30], [3, 40], [3, 50]]),
    ],
  },
  {
    id: "crunch", nama: "Crunch perut", mulai: m(0, 2, 4),
    cara: ["Berbaring, lutut ditekuk, tangan di samping kepala.", "Angkat bahu dari lantai dengan otot perut. Jangan menarik leher.", "Turun perlahan."],
    tangga: [
      ...t("Crunch perut", "kali", 45, [[2, 8], [2, 10], [2, 12], [2, 15], [3, 12], [3, 15]]),
      ...t("Bicycle crunch", "kali", 45, [[3, 8], [3, 10], [3, 12]], true),
      ...t("V-up", "kali", 60, [[3, 8], [3, 10]]),
    ],
  },
  {
    id: "punggung", nama: "Superman", mulai: m(0, 2, 4),
    cara: ["Tengkurap, tangan lurus ke depan.", "Angkat dada dan paha sedikit dari lantai, pandangan ke bawah.", "Gerakan kecil dan terkontrol. Penyeimbang untuk push-up dan crunch."],
    tangga: [
      ...t("Bird dog", "kali", 45, [[2, 8], [2, 10]], true),
      ...t("Superman", "kali", 45, [[2, 10], [2, 12], [3, 10], [3, 12]]),
      ...t("Superman tahan 3 detik", "kali", 45, [[3, 8], [3, 10], [3, 12]]),
    ],
  },
  {
    id: "plank", nama: "Plank", mulai: m(0, 4, 5),
    cara: ["Siku tepat di bawah bahu, badan satu garis lurus.", "Kencangkan perut dan bokong, tetap bernapas.", "Berhenti ketika pinggang mulai turun, bukan ketika waktu habis."],
    tangga: [
      ...t("Plank lutut", "detik", 45, [[3, 20]]),
      ...t("Plank", "detik", 45, [[3, 20], [3, 30], [3, 45], [4, 45], [4, 50], [4, 60]]),
      ...t("Plank angkat kaki bergantian", "detik", 45, [[3, 30], [3, 45], [3, 60]]),
    ],
  },
  {
    id: "tarik", nama: "Tarikan punggung", mulai: m(0, 1, 4),
    cara: ["Pakai meja yang berat dan kokoh. Coba dulu dengan sebagian berat badan.", "Tarik dada ke tepi meja sambil merapatkan tulang belikat.", "Turun perlahan sampai lengan lurus."],
    tangga: [
      ...t("Row ransel berisi buku", "kali", 60, [[2, 10], [3, 10], [3, 12]]),
      ...t("Row di bawah meja, lutut ditekuk", "kali", 75, [[3, 6], [3, 8], [3, 10]]),
      ...t("Row di bawah meja, kaki lurus", "kali", 75, [[3, 6], [3, 8], [3, 10], [3, 12]]),
    ],
  },
  {
    id: "pullup", nama: "Pull-up", mulai: m(0, 1, 5),
    cara: ["Pastikan palang terpasang kuat sebelum digantungi.", "Mulai dengan menarik bahu ke bawah, baru tekuk siku.", "Turun perlahan 3 detik."],
    tangga: [
      ...t("Bergantung di palang", "detik", 60, [[3, 15], [3, 25]]),
      ...t("Pull-up negatif", "kali", 90, [[3, 3], [3, 4], [3, 5]]),
      ...t("Pull-up", "kali", 90, [[3, 2], [3, 3], [3, 4], [3, 5], [3, 6], [3, 8]]),
    ],
  },
  {
    id: "pike", nama: "Pike push-up", mulai: m(0, 1, 4),
    cara: ["Pinggul tinggi, badan membentuk huruf V terbalik.", "Turunkan kepala ke depan di antara tangan, lalu dorong ke atas.", "Melatih bahu, langkah awal menuju handstand push-up."],
    tangga: [
      ...t("Tahan posisi pike", "detik", 45, [[3, 15]]),
      ...t("Pike push-up separuh", "kali", 60, [[2, 6], [2, 8]]),
      ...t("Pike push-up", "kali", 75, [[2, 8], [3, 8], [3, 10], [3, 12]]),
      ...t("Pike push-up kaki di kursi", "kali", 90, [[3, 6], [3, 8], [3, 10]]),
    ],
  },
  {
    id: "lunge", nama: "Lunge", mulai: m(0, 1, 4),
    cara: ["Langkah ke belakang, kedua lutut ditekuk kira-kira 90 derajat.", "Tumpuan di tumit kaki depan, badan tegak.", "Pegang dinding kalau belum seimbang."],
    tangga: [
      ...t("Lunge mundur", "kali", 60, [[2, 6], [2, 8], [3, 8], [3, 10]], true),
      ...t("Split squat", "kali", 60, [[3, 8], [3, 10], [3, 12]], true),
      ...t("Bulgarian split squat", "kali", 75, [[3, 6], [3, 8], [3, 10], [3, 12]], true),
    ],
  },
  {
    id: "bridge", nama: "Glute bridge", mulai: m(0, 1, 3),
    cara: ["Berbaring, lutut ditekuk, telapak kaki menempel di lantai.", "Dorong pinggul ke atas dengan bokong, tahan 1 detik.", "Jangan melengkungkan pinggang."],
    tangga: [
      ...t("Glute bridge", "kali", 45, [[2, 10], [2, 12], [3, 12], [3, 15]]),
      ...t("Glute bridge satu kaki", "kali", 60, [[3, 6], [3, 8], [3, 10], [3, 12]], true),
    ],
  },
  {
    id: "legraise", nama: "Leg raise", mulai: m(0, 2, 4),
    cara: ["Berbaring, pinggang bawah ditekan ke lantai sepanjang gerakan.", "Kalau pinggang mulai terangkat, perkecil gerakannya."],
    tangga: [
      ...t("Dead bug", "kali", 45, [[2, 6], [2, 8]], true),
      ...t("Angkat lutut berbaring", "kali", 45, [[2, 10], [3, 10]]),
      ...t("Leg raise", "kali", 60, [[3, 8], [3, 10], [3, 12], [3, 15]]),
      ...t("Hollow hold", "detik", 60, [[3, 20], [3, 30], [3, 40]]),
    ],
  },
  {
    id: "lompat", nama: "Lompat tali bayangan", mulai: m(0, 1, 2), bertahap: true, aerobik: 1,
    cara: ["Lompat kecil seolah memakai tali, tumit ringan.", "Putar pergelangan tangan, bahu rileks."],
    tangga: t("Lompat tali bayangan", "menit", 30, [[2, 1], [3, 1], [4, 1], [3, 2], [4, 2]]),
  },
  {
    id: "shadow", nama: "Shadow boxing", mulai: m(0, 1, 3), bertahap: true, sesi: 2, aerobik: 1,
    cara: ["Tangan kembali menjaga dagu setelah setiap pukulan.", "Putar pinggul dan kaki belakang saat cross. Siku jangan dikunci lurus.", "Ronde 1 jab dan cross, ronde 2 tambah gerak kaki, ronde 3 tambah slip dan hook. Ulangi urutannya untuk ronde berikutnya."],
    tangga: t("Shadow boxing", "menit", 60, [[3, 1], [3, 2], [4, 2], [5, 2], [6, 2], [4, 3], [5, 3], [6, 3]]),
  },
  {
    id: "sideplank", nama: "Side plank", mulai: m(0, 1, 2),
    cara: ["Siku di bawah bahu, pinggul diangkat sampai badan lurus.", "Otot samping perut membantu tenaga putar saat memukul."],
    tangga: [
      ...t("Side plank lutut", "detik", 30, [[2, 15]], true),
      ...t("Side plank", "detik", 30, [[2, 20], [2, 30], [3, 30], [3, 45]], true),
    ],
  },
  {
    id: "jog", nama: "Jogging", mulai: m(0, 2, 6), bertahap: true, sesi: 2, aerobik: 2,
    cara: ["Pelan saja: kamu masih bisa bicara dalam kalimat pendek.", "Langkah pendek dan ringan, bahu rileks.", "Ada nyeri tajam di lutut, tulang kering, atau dada? Berhenti."],
    tangga: [
      ...t("Lari dan jalan", "menit", 90, [[8, 1]]),
      ...t("Lari dan jalan", "menit", 120, [[6, 1.5], [5, 2], [4, 3], [3, 5]]),
      ...t("Lari dan jalan", "menit", 180, [[2, 8], [2, 9], [2, 10]]),
      ...t("Lari tanpa henti", "menit", 0, [[1, 22], [1, 24], [1, 26], [1, 28], [1, 30], [1, 33], [1, 36], [1, 39], [1, 42], [1, 45]]),
    ],
  },
  {
    id: "jalan", nama: "Jalan santai", mulai: m(0, 0, 1), bertahap: true, aerobik: 1,
    cara: ["Jalan nyaman di luar rumah. Tujuannya pulih, bukan mengejar capek."],
    tangga: t("Jalan santai", "menit", 0, [[1, 20], [1, 25], [1, 30]]),
  },
];

export const LATIHAN: Record<string, Latihan> = Object.fromEntries(daftar.map((l) => [l.id, l]));

/** Baris tanpa tingkat. */
export const TETAP: Record<string, { label: string; target: string; mnt: number; cara: string[] }> = {
  pemanasan: { label: "Pemanasan", target: "5 menit", mnt: 0, cara: ["Putar bahu, pinggul, dan pergelangan. Lalu jalan di tempat dan beberapa squat pelan."] },
  jalancepat: { label: "Pemanasan jalan cepat", target: "5 menit", mnt: 5, cara: ["Jalan makin cepat sampai badan hangat."] },
  pendinginan: { label: "Pendinginan dan peregangan", target: "5 menit", mnt: 0, cara: ["Tahan tiap peregangan 20 sampai 30 detik. Jangan dipantul."] },
  peregangan: { label: "Peregangan seluruh badan", target: "10 menit", mnt: 0, cara: ["Betis, paha depan dan belakang, pinggul, dada, bahu."] },
  istirahat: { label: "Istirahat seharian", target: "Tanpa latihan", mnt: 0, cara: ["Tubuh membangun diri saat istirahat. Hari ini tetap dihitung sebagai progress."] },
  h_tidur: { label: "Tidur 7 jam atau lebih", target: "Semalam", mnt: 0, cara: ["Tidur adalah waktu pemulihan utama. Orang dewasa disarankan tidur sedikitnya 7 jam."] },
  h_makan: { label: "Makan sayur dan buah", target: "5 porsi", mnt: 0, cara: ["WHO menyarankan sedikitnya 400 gram sehari, kira-kira 5 porsi."] },
  h_minum: { label: "Minum cukup air", target: "Sepanjang hari", mnt: 0, cara: ["Patokan mudah: warna urine kuning muda. Tambah saat berkeringat."] },
};
export const KEBIASAAN = ["h_tidur", "h_makan", "h_minum"];

export const JENIS: Record<Jenis, { nama: string; ringkas: string; isi: string[] }> = {
  rumahan: { nama: "Workout rumahan", ringkas: "Rumahan", isi: ["pemanasan", "pushup", "squat", "jack", "crunch", "punggung", "plank", "pendinginan"] },
  kalistenik: { nama: "Kalistenik", ringkas: "Kalistenik", isi: ["pemanasan", "tarik", "pike", "lunge", "bridge", "legraise", "pendinginan"] },
  jogging: { nama: "Jogging", ringkas: "Jogging", isi: ["jalancepat", "jog", "pendinginan"] },
  boxing: { nama: "Shadow boxing", ringkas: "Boxing", isi: ["pemanasan", "lompat", "shadow", "sideplank", "pendinginan"] },
  pemulihan: { nama: "Pemulihan aktif", ringkas: "Pulih", isi: ["jalan", "peregangan"] },
  istirahat: { nama: "Istirahat", ringkas: "Istirahat", isi: ["istirahat"] },
};
/** Aktivitas di luar to-do. berat = perkiraan awal: umumnya membuat susah mengobrol. */
export const AKTIVITAS: { id: string; nama: string; berat: boolean; jarak?: boolean; kardio?: false }[] = [
  { id: "jogging", nama: "Jogging", berat: true, jarak: true },
  { id: "jalan", nama: "Jalan kaki", berat: false, jarak: true },
  { id: "sepeda", nama: "Bersepeda", berat: false, jarak: true },
  { id: "renang", nama: "Berenang", berat: true, jarak: true },
  { id: "bola", nama: "Futsal atau bola", berat: true },
  { id: "badminton", nama: "Badminton", berat: false },
  { id: "boxing", nama: "Boxing", berat: false },
  { id: "kekuatan", nama: "Latihan beban", berat: false, kardio: false },
  { id: "lain", nama: "Lainnya", berat: false },
];
export const URUTAN_JENIS = Object.keys(JENIS) as Jenis[];
export const JADWAL_AWAL: Jenis[] = ["rumahan", "jogging", "kalistenik", "istirahat", "boxing", "jogging", "pemulihan"];
