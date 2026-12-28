import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const kolom = [
  ['nama_pria', 'Nama pengantin pria'],
  ['nama_wanita', 'Nama pengantin wanita'],
  ['tanggal', 'Tanggal pernikahan', 'date'],
  ['lokasi_akad', 'Lokasi akad'],
  ['lokasi_resepsi', 'Lokasi resepsi'],
  ['tema', 'Tema pernikahan'],
  ['deskripsi', 'Deskripsi', 'area'],
]
const gayaArea = { width: '100%', font: 'inherit', padding: 12,
  borderRadius: 12, border: '1px solid #c9d5c4' }
const titik = (teks) => (teks === '' ? '' : Number(teks).toLocaleString('id-ID'))

export default function Profil({ role }) {
  const admin = role === 'admin'
  const [form, setForm] = useState(null)
  const [anggaran, setAnggaran] = useState('')
  const [pesan, setPesan] = useState('')
  const [sibuk, setSibuk] = useState(false)

  useEffect(() => {
    Promise.all([
      supabase.from('wedding').select('*').eq('id', 1).maybeSingle(),
      admin
        ? supabase.from('wedding_anggaran').select('total').eq('id', 1).maybeSingle()
        : Promise.resolve({ data: null }),
    ]).then(([w, a]) => {
      const error = w.error || a.error
      if (error) return setPesan('Gagal memuat: ' + error.message)
      setForm(Object.fromEntries(kolom.map(([k]) => [k, w.data?.[k] || ''])))
      setAnggaran(a.data ? String(a.data.total) : '')
    })
  }, [admin])

  const simpan = async (e) => {
    e.preventDefault()
    setSibuk(true)
    const isian = Object.fromEntries(
      kolom.map(([k]) => [k, form[k].trim() || null]))
    const w = await supabase.from('wedding').upsert({ id: 1, ...isian })
    const a = w.error ? w : await supabase.from('wedding_anggaran')
      .upsert({ id: 1, total: Number(anggaran || 0) })
    setSibuk(false)
    setPesan(a.error ? 'Gagal: ' + a.error.message : 'Profil tersimpan.')
  }

  if (!form) return <p>{pesan || 'Memuat profil...'}</p>

  return (
    <section>
      <h2>Profil Pernikahan</h2>
      {pesan && <p role="status">{pesan}</p>}
      {admin ? (
        <form className="isian" onSubmit={simpan} style={{ textAlign: 'left' }}>
          {kolom.map(([k, label, jenis]) => (
            <label key={k}>{label}
              {jenis === 'area'
                ? <textarea rows="4" style={gayaArea} value={form[k]}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                : <input type={jenis || 'text'} value={form[k]}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })} />}
            </label>
          ))}
          <label>Total anggaran (Rp)
            <input inputMode="numeric" value={titik(anggaran)}
              onChange={(e) => setAnggaran(e.target.value.replace(/\D/g, ''))} />
          </label>
          <button disabled={sibuk}>{sibuk ? 'Menyimpan...' : 'Simpan'}</button>
        </form>
      ) : (
        <div className="kartu" style={{ textAlign: 'left' }}>
          {kolom.map(([k, label]) => (
            <p key={k}><small>{label}</small><br />{form[k] || '-'}</p>
          ))}
        </div>
      )}
    </section>
  )
}
