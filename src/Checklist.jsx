import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const kosong = { judul: '', tenggat: '', penanggung_jawab: '' }

export default function Checklist({ role }) {
  const [tugas, setTugas] = useState([])
  const [baru, setBaru] = useState(kosong)
  const [pesan, setPesan] = useState('')
  const [versi, setVersi] = useState(0)
  const bisaUbah = role === 'admin' || role === 'keluarga'

  useEffect(() => {
    supabase.from('tasks').select('*')
      .order('selesai').order('tenggat').order('id')
      .then(({ data, error }) => {
        if (error) setPesan(error.message)
        else setTugas(data)
      })
  }, [versi])

  const jalankan = async (query) => {
    const { error } = await query
    setPesan(error ? error.message : '')
    setVersi((v) => v + 1)
    return !error
  }

  const tambah = async (e) => {
    e.preventDefault()
    const ok = await jalankan(supabase.from('tasks').insert({
      judul: baru.judul.trim(),
      tenggat: baru.tenggat || null,
      penanggung_jawab: baru.penanggung_jawab.trim() || null,
      selesai: false,
    }))
    if (ok) setBaru(kosong)
  }

  const isi = (kolom) => (e) => setBaru({ ...baru, [kolom]: e.target.value })

  return (
    <section>
      <h2>Checklist</h2>
      {pesan && <p>Gagal: {pesan}</p>}
      {bisaUbah && (
        <form className="isian" onSubmit={tambah}>
          <input placeholder="Nama tugas" value={baru.judul}
            onChange={isi('judul')} required />
          <input type="date" aria-label="Tenggat" value={baru.tenggat}
            onChange={isi('tenggat')} />
          <input placeholder="Penanggung jawab" value={baru.penanggung_jawab}
            onChange={isi('penanggung_jawab')} />
          <button>Tambah</button>
        </form>
      )}
      {tugas.map((t) => (
        <div className="baris" key={t.id}>
          <input type="checkbox" checked={!!t.selesai} disabled={!bisaUbah}
            onChange={() => jalankan(supabase.from('tasks')
              .update({ selesai: !t.selesai }).eq('id', t.id))} />
          <div>
            <strong>{t.judul}</strong>
            <br />
            <small>{t.tenggat || 'Tanpa tenggat'} · {t.penanggung_jawab || '-'}</small>
          </div>
          {bisaUbah && (
            <button onClick={() => window.confirm(`Hapus "${t.judul}"?`) &&
              jalankan(supabase.from('tasks').delete().eq('id', t.id))}>
              Hapus
            </button>
          )}
        </div>
      ))}
    </section>
  )
}