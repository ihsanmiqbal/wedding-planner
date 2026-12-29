export const judul = ['Nama', 'Kategori', 'Pihak', 'Nomor WhatsApp', 'Jumlah Undangan']

// 0812-3456 -> 628123456. Kosong jika nomornya tidak masuk akal.
export function nomorWa(teks) {
  let n = String(teks ?? '').replace(/\D/g, '')
  if (n.startsWith('0')) n = '62' + n.slice(1)
  else if (n.startsWith('8')) n = '62' + n
  return n.length >= 10 && n.length <= 15 ? n : ''
}

const kunci = (t) => `${t.nama.toLowerCase()}|${t.whatsapp || ''}`

// Mengubah baris Excel menjadi data tamu, sekaligus mencatat yang dilewati.
export function barisKeTamu(baris, lama) {
  const [kepala = [], ...isi] = baris
  const kolom = judul.map((j) => kepala.findIndex(
    (k) => String(k ?? '').trim().toLowerCase() === j.toLowerCase()))
  if (kolom[0] < 0) return { baru: [], catatan: ['Kolom "Nama" tidak ditemukan.'] }

  const sudah = new Set(lama.map(kunci))
  const baru = []
  const catatan = []
  isi.forEach((r, i) => {
    const [nama, kelompok, pihak, wa, jumlah] =
      kolom.map((k) => String(r[k] ?? '').trim())
    if (!nama) return
    const no = i + 2
    const sisi = pihak.toLowerCase()
    const tamu = {
      nama,
      kelompok: kelompok || null,
      pihak: ['pria', 'wanita'].includes(sisi) ? sisi : null,
      whatsapp: nomorWa(wa) || null,
      jumlah: Math.max(1, parseInt(jumlah, 10) || 1),
    }
    if (sudah.has(kunci(tamu))) return catatan.push(`Baris ${no}: ${nama} sudah ada, dilewati.`)
    if (wa && !tamu.whatsapp) catatan.push(`Baris ${no}: nomor ${nama} tidak valid, dikosongkan.`)
    if (pihak && !tamu.pihak) catatan.push(`Baris ${no}: pihak ${nama} harus "pria" atau "wanita".`)
    sudah.add(kunci(tamu))
    baru.push(tamu)
  })
  return { baru, catatan }
}

// Pustaka Excel baru diunduh saat dipakai, supaya aplikasi tetap ringan.
export async function bacaExcel(file) {
  const { readSheet } = await import('read-excel-file/browser')
  return readSheet(file)
}

export async function simpanExcel(namaFile, kepala, baris) {
  const { default: tulis } = await import('write-excel-file/browser')
  const sel = (v) => (typeof v === 'number'
    ? { type: Number, value: v } : { type: String, value: String(v ?? '') })
  const data = [kepala.map((k) => ({ type: String, value: k, fontWeight: 'bold' })),
    ...baris.map((r) => r.map(sel))]
  await tulis(data, { columns: kepala.map(() => ({ width: 22 })) }).toFile(namaFile)
}
