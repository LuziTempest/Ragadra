/** Ikon bertema RPG dari public/ikon.svg (game-icons.net, CC BY 3.0). */
export type NamaIkon =
  | "ksatria" | "penyihir" | "pemanah" | "barbar" | "pencuri" | "ninja" | "goblin" | "kerangka"
  | "golem" | "mimik" | "naga" | "lendir" | "koin" | "peti" | "petiKunci" | "kastil"
  | "tenda" | "peta" | "pedang" | "perisai" | "gulungan" | "piala" | "ramuan" | "ramuan2"
  | "ramuan3" | "gembok" | "mantra" | "permata" | "bulan" | "apiUnggun" | "gunung" | "pinus"
  | "mahkota" | "medali" | "sepatu" | "tinju" | "pena" | "kompas" | "roda" | "bintang"
  | "tongkat" | "otot" | "lompat" | "meditasi" | "buah" | "air" | "tidur" | "panah"
  | "hantu" | "api" | "bot" | "beban" | "tulang" | "kaki" | "perut" | "toko"
  | "tengkorak" | "gantung"
  | "wyvern" | "nagaDuri" | "nagaLaut" | "nagaPerisai" | "benteng" | "kuda" | "gargoyle";

export function Rpg({ n, size = 24, className, style }: { n: NamaIkon; size?: number | string; className?: string; style?: React.CSSProperties }) {
  return <svg width={size} height={size} viewBox="0 0 512 512" className={className} style={style} aria-hidden="true" focusable="false"><use href={`/ikon.svg#${n}`} /></svg>;
}
