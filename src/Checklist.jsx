import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const kosong = { judul: '', tenggat: '', penanggung_jawab: '' }

export default function Checklist({ role }) {
  const [tugas, setTugas] = useState([])
  const [form, setForm] = useState(kosong)
  const [idEdit, setIdEdit] = useState(null)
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

  const batal = () => {
    setIdEdit(null)
    setForm(kosong)
  }

  const edit = (t) => {
    setIdEdit(t.id)
    setForm({
      judul: t.judul || '',
      tenggat: t.tenggat || '',
      penanggung_jawab: t.penanggung_jawab || '',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const simpan = async (e) => {
    e.preventDefault()
    const isian = {
      judul: form.judul.trim(),
      tenggat: form.tenggat || null,
      penanggung_jawab: form.penanggung_jawab.trim() || null,
    }
    const ok = await jalankan(idEdit === null
      ? supabase.from('tasks').insert({ ...isian, selesai: false })
      : supabase.from('tasks').update(isian).eq('id', idEdit))
    if (ok) batal()
  }

  const hapus = async (t) => {
    if (!window.confirm(`Hapus "${t.judul}"?`)) return
    const ok = await jalankan(supabase.from('tasks').delete().eq('id', t.id))
    if (ok && t.id === idEdit) batal()
  }

  const isi = (kolom) => (e) => setForm({ ...form, [kolom]: e.target.value })

  return (
    <section>
      <h2>{idEdit === null ? 'Checklist' : 'Edit Tugas'}</h2>
      {pesan && <p>Gagal: {pesan}</p>}
      {bisaUbah && (
        <form className="isian" onSubmit={simpan}>
          <input placeholder="Nama tugas" value={form.judul}
            onChange={isi('judul')} required />
          <input type="date" aria-label="Tenggat" value={form.tenggat}
            onChange={isi('tenggat')} />
          <input placeholder="Penanggung jawab" value={form.penanggung_jawab}
            onChange={isi('penanggung_jawab')} />
          <button>{idEdit === null ? 'Tambah' : 'Simpan perubahan'}</button>
          {idEdit !== null && (
            <button type="button" onClick={batal}>Batal</button>
          )}
        </form>
      )}
      {tugas.map((t) => (
        <div className="baris" key={t.id}>
          <input type="checkbox" checked={!!t.selesai} disabled={!bisaUbah}
            aria-label={`Selesai: ${t.judul}`}
            onChange={() => jalankan(supabase.from('tasks')
              .update({ selesai: !t.selesai }).eq('id', t.id))} />
          <div>
            <strong>{t.judul}</strong>
            <br />
            <small>{t.tenggat || 'Tanpa tenggat'} · {t.penanggung_jawab || '-'}</small>
          </div>
          {bisaUbah && (
            <>
              <button onClick={() => edit(t)}>Edit</button>
              <button onClick={() => hapus(t)}>Hapus</button>
            </>
          )}
        </div>
      ))}
    </section>
  )
}