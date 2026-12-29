export const rupiah = (n) => (n < 0 ? '-' : '') +
  'Rp' + Math.abs(Number(n || 0)).toLocaleString('id-ID')
export const jumlah = (rows, kolom = 'nominal') =>
  rows.reduce((t, r) => t + Number(r[kolom] || 0), 0)
export const kategoriAnggaran = ['Venue', 'Catering', 'Dekorasi', 'Makeup', 'Busana',
  'Dokumentasi', 'Undangan', 'Souvenir', 'Entertainment', 'Administrasi', 'Lain-lain']
export const jenisTagihan = { dp: 'DP', termin: 'Termin', pelunasan: 'Pelunasan' }
export const dibayar = (pembayaran, kunci, id) =>
  jumlah(pembayaran.filter((p) => p[kunci] === id))
