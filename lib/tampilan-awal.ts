export const KUNCI_TAMPILAN = "hs-tampilan";

/** Dijalankan sebelum halaman tampil supaya pilihan tidak berkedip. hs-tema adalah format lama. */
export const SKRIP_AWAL = `try{var d=document.documentElement.dataset,t=JSON.parse(localStorage.getItem("${KUNCI_TAMPILAN}")||"null")||(localStorage.getItem("hs-tema")==="terang"?{tema:"terang"}:{});for(var k in t)d[k]=t[k]}catch(e){}`;
