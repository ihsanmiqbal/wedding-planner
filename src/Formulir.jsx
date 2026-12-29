import { useState } from 'react'

// Form kecil yang dipakai bersama. Jenis isian: teks, uang, tanggal, pilihan.
export default function Formulir({ isian, awal, onSimpan, onBatal, tombol = 'Simpan' }) {
  const [nilai, setNilai] = useState(() => Object.fromEntries(
    isian.map((f) => [f.nama, String(awal?.[f.nama] ?? f.awal ?? '')])))
  const [sibuk, setSibuk] = useState(false)

  const kirim = async (e) => {
    e.preventDefault()
    setSibuk(true)
    const data = Object.fromEntries(isian.map((f) => {
      const v = nilai[f.nama].trim()
      if (v === '') return [f.nama, null]
      return [f.nama, f.jenis === 'uang' || f.angka ? Number(v) : v]
    }))
    const ok = await onSimpan(data)
    setSibuk(false)
    if (ok && !awal?.id) {
      setNilai(Object.fromEntries(isian.map((f) => [f.nama, String(f.awal ?? '')])))
    }
  }

  return (
    <form className="isian" onSubmit={kirim} style={{ textAlign: 'left' }}>
      {isian.map((f) => {
        const ubah = (v) => setNilai((lama) => ({ ...lama, [f.nama]: v }))
        const umum = { required: f.wajib, value: nilai[f.nama] }
        let kotak
        if (f.jenis === 'pilihan') {
          kotak = (
            <select {...umum} onChange={(e) => ubah(e.target.value)}>
              <option value="">{f.kosong || 'Pilih'}</option>
              {f.pilihan.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
            </select>
          )
        } else if (f.jenis === 'uang') {
          kotak = (
            <input {...umum} inputMode="numeric"
              value={nilai[f.nama] && Number(nilai[f.nama]).toLocaleString('id-ID')}
              onChange={(e) => ubah(e.target.value.replace(/\D/g, ''))} />
          )
        } else {
          kotak = (
            <>
              <input {...umum} type={f.jenis === 'tanggal' ? 'date' : 'text'}
                list={f.saran && `saran-${f.nama}`} onChange={(e) => ubah(e.target.value)} />
              {f.saran && (
                <datalist id={`saran-${f.nama}`}>
                  {f.saran.map((s) => <option key={s} value={s} />)}
                </datalist>
              )}
            </>
          )
        }
        return <label key={f.nama}>{f.label}{kotak}</label>
      })}
      <button disabled={sibuk}>{tombol}</button>
      {onBatal && <button type="button" onClick={onBatal}>Batal</button>}
    </form>
  )
}
