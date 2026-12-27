/** Daftar elemen gambar di public/aset. Ditulis di satu tempat supaya kode dan berkasnya selalu cocok. */
export const TANAH = {
  pahlawan: {"ksatria": 0.944, "penyihir": 0.914, "pemanah": 0.94, "barbar": 0.944, "pemburu": 0.938, "paladin": 0.945, "bayangan": 0.933, "tabib": 0.9},
  monster: {"goblin": 0.94, "kerangka": 0.948, "golem": 0.913, "mimik": 0.915, "naga": 0.847, "lendir": 0.931, "minotaur": 0.917, "ratu-laba": 0.883, "serigala": 0.922, "kesatria-hampa": 0.837, "griffin": 0.848, "raja-lich": 0.891},
} as const;
export type IdPahlawan = keyof typeof TANAH.pahlawan;
export type IdMonster = keyof typeof TANAH.monster;

export const BENDA = {
  "sepatu-bot": "Sepatu bot",
  "tengkorak-mahkota": "Tengkorak bermahkota",
  "api": "Api abadi",
  "bintang": "Bintang penuntun",
  "api-unggun": "Api unggun",
  "zirah": "Zirah dada",
  "menara": "Menara",
  "sepatu-bersayap": "Sepatu bersayap",
  "sarung-tangan": "Sarung tangan besi",
  "peta": "Peta terbentang",
  "kepala-naga": "Kepala naga",
  "mahkota": "Mahkota kerajaan",
  "pedang-silang": "Pedang bersilang",
  "perisai": "Perisai",
  "helm": "Helm kesatria",
  "busur": "Busur dan panah",
  "tongkat": "Tongkat sihir",
  "kapak": "Kapak perang",
  "palu": "Palu suci",
  "ramuan-tidur": "Ramuan tidur",
  "ramuan-tenaga": "Ramuan tenaga",
  "mangkuk-sayur": "Mangkuk sayur dan buah",
  "kantong-air": "Kantong air",
  "peti-harta": "Peti harta",
  "peti-terbuka": "Peti harta terbuka",
  "koin": "Koin emas",
  "gulungan": "Gulungan jurnal",
  "kitab": "Kitab monster",
  "kompas": "Kompas",
  "kunci": "Kunci gerbang",
  "roda-gigi": "Roda gigi dan kunci",
  "tenda": "Tenda kemah",
  "bola-kristal": "Bola kristal",
  "lentera": "Lentera",
  "kristal-xp": "Kristal pengalaman",
  "piala": "Piala juara",
  "sasaran": "Papan sasaran",
} as const;
export type IdBenda = keyof typeof BENDA;

export const PERAGA = {
  "pemanasan": "Pemanasan",
  "jalan-cepat": "Pemanasan jalan cepat",
  "push-up": "Push-up",
  "squat": "Squat",
  "jumping-jack": "Jumping jack",
  "crunch": "Crunch perut",
  "superman": "Superman",
  "plank": "Plank",
  "row-ransel": "Row ransel berisi buku",
  "pike-push-up": "Pike push-up",
  "lunge": "Lunge mundur",
  "glute-bridge": "Glute bridge",
  "leg-raise": "Angkat kaki berbaring",
  "jogging": "Lari dan jalan",
  "lompat-tali": "Lompat tali bayangan",
  "shadow-boxing": "Shadow boxing",
  "side-plank": "Side plank",
  "jalan-santai": "Jalan santai",
  "peregangan": "Peregangan seluruh badan",
  "pendinginan": "Pendinginan dan peregangan",
  "istirahat": "Istirahat seharian",
  "pull-up": "Pull-up",
} as const;
export type IdPeraga = keyof typeof PERAGA;

/** Semua nama yang bisa dipakai komponen Ikon. */
export type NamaIkon = IdBenda | IdPahlawan | IdMonster | `latihan-${IdPeraga}`;

export type IdAdegan = "gerbang-naga" | "barak" | "hutan-pinus" | "menara" | "api-unggun" | "arena" | "pondok-penyihir";
export const ADEGAN: Record<IdAdegan, { nama: string; ket: string }> = {
  "gerbang-naga": { nama: "Gerbang Naga", ket: "Halaman depan dan dasbor" },
  barak: { nama: "Barak Ksatria", ket: "Hari workout rumahan" },
  menara: { nama: "Menara Pencuri", ket: "Hari kalistenik" },
  "hutan-pinus": { nama: "Hutan Pinus", ket: "Hari jogging" },
  arena: { nama: "Arena Duel", ket: "Hari shadow boxing" },
  "pondok-penyihir": { nama: "Pondok Penyihir", ket: "Hari pemulihan aktif" },
  "api-unggun": { nama: "Api Unggun", ket: "Hari istirahat" },
};
export const BANGUNAN = {
  kastil: { nama: "Kastil", ket: "Rumah para petualang", href: "/" },
  barak: { nama: "Barak", ket: "Tempat menempa tenaga", href: "/kitab" },
  menara: { nama: "Menara", ket: "Jadwal satu minggu", href: "/jadwal" },
  arena: { nama: "Arena", ket: "Balai hadiah dan lencana", href: "/hadiah" },
  pondok: { nama: "Pondok", ket: "Ruang pengaturan", href: "/pengaturan" },
  gua: { nama: "Gua", ket: "Sarang monster mingguan", href: "/kitab?bab=monster" },
} as const;
export type IdBangunan = keyof typeof BANGUNAN;

/** Gerakan peraga untuk setiap id latihan di program. */
const PERAGA_LATIHAN: Record<string, IdPeraga> = {
  pemanasan: "pemanasan", jalancepat: "jalan-cepat", pendinginan: "pendinginan", peregangan: "peregangan", istirahat: "istirahat",
  pushup: "push-up", squat: "squat", jack: "jumping-jack", crunch: "crunch", punggung: "superman", plank: "plank",
  tarik: "row-ransel", pullup: "pull-up", pike: "pike-push-up", lunge: "lunge", bridge: "glute-bridge", legraise: "leg-raise",
  lompat: "lompat-tali", shadow: "shadow-boxing", sideplank: "side-plank", jog: "jogging", jalan: "jalan-santai",
  x_jogging: "jogging", x_jalan: "jalan-santai", x_boxing: "shadow-boxing", x_kekuatan: "row-ransel",
};
/** Latihan buatan sendiri dicocokkan dari namanya. Yang lebih khusus ditulis lebih dulu. */
const DARI_NAMA: [RegExp, IdPeraga][] = [
  [/pike/i, "pike-push-up"], [/push.?up/i, "push-up"], [/pull.?up|chin.?up/i, "pull-up"], [/side.?plank/i, "side-plank"], [/plank/i, "plank"],
  [/lunge/i, "lunge"], [/squat|jongkok/i, "squat"], [/jumping.?jack/i, "jumping-jack"], [/crunch|sit.?up/i, "crunch"], [/superman/i, "superman"],
  [/bridge/i, "glute-bridge"], [/leg.?raise|angkat kaki/i, "leg-raise"], [/lompat tali|skipping/i, "lompat-tali"], [/boxing|tinju/i, "shadow-boxing"],
  [/jogging|lari/i, "jogging"], [/jalan/i, "jalan-santai"], [/peregangan|stretching|yoga/i, "peregangan"], [/\brow\b/i, "row-ransel"],
];
export function peraga(id: string, nama = ""): IdPeraga | null {
  const k = id.startsWith("x_") ? id.split("_").slice(0, 2).join("_") : id;
  if (PERAGA_LATIHAN[k]) return PERAGA_LATIHAN[k];
  return id.startsWith("c_") || id.startsWith("x_lain") ? DARI_NAMA.find(([r]) => r.test(nama))?.[1] ?? null : null;
}
/** Nama gerakan yang benar-benar diperagakan gambar. Variasi lain diberi keterangan. */
const COCOK: Partial<Record<IdPeraga, string[]>> = {
  "lunge": ["Lunge mundur"], "jogging": ["Lari dan jalan", "Lari tanpa henti", "Jogging"], "lompat-tali": ["Lompat tali bayangan"], "leg-raise": ["Leg raise"], "row-ransel": ["Row ransel berisi buku"],
};
export const variasi = (p: IdPeraga, nama: string) => !(COCOK[p] ?? [PERAGA[p]]).some((n) => nama.toLowerCase().startsWith(n.toLowerCase()) && !/[a-z]/i.test(nama.slice(n.length).replace(/^ \d+([.,]\d+)? km$/, "")));
