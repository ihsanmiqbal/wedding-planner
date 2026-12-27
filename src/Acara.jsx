import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const kosong = { jam: '', kegiatan: '', petugas: '' }

export default function Acara({ role }) {
  const [acara, setAcara] = useState([])
  const [form, setForm] = useState(kosong)
  const [idEdit, setIdEdit] = useState(null)
  const [pesan, setPesan] = useState('')
  const [versi, setVersi] = useState(0)
  const bisaUbah = role === 'admin' || role === 'keluarga'

  useEffect(() => {
    supabase.from('events').select('*').order('jam').order('id')
      .then(({ data, error }) => {
        if (error) setPesan(error.message)
        else setAcara(data)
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

  const edit = (a) => {
    setIdEdit(a.id)
    setForm({
      jam: a.jam?.slice(0, 5) || '',
      kegiatan: a.kegiatan || '',
      petugas: a.petugas || '',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const simpan = async (e) => {
    e.preventDefault()
    const isian = {
      jam: form.jam,
      kegiatan: form.kegiatan.trim(),
      petugas: form.petugas.trim() || null,
    }
    const ok = await jalankan(idEdit === null
      ? supabase.from('events').insert(isian)
      : supabase.from('events').update(isian).eq('id', idEdit))
    if (ok) batal()
  }

  const hapus = async (a) => {
    if (!window.confirm(`Hapus "${a.kegiatan}"?`)) return
    const ok = await jalankan(supabase.from('events').delete().eq('id', a.id))
    if (ok && a.id === idEdit) batal()
  }

  const isi = (kolom) => (e) => setForm({ ...form, [kolom]: e.target.value })

  return (
    <section>
      <h2>{idEdit === null ? 'Susunan Acara' : 'Edit Acara'}</h2>
      {pesan && <p>Gagal: {pesan}</p>}
      {bisaUbah && (
        <form className="isian" onSubmit={simpan}>
          <input type="time" aria-label="Jam" value={form.jam}
            onChange={isi('jam')} required />
          <input placeholder="Kegiatan (mis. Akad nikah)" value={form.kegiatan}
            onChange={isi('kegiatan')} required />
          <input placeholder="Petugas" value={form.petugas}
            onChange={isi('petugas')} />
          <button>{idEdit === null ? 'Tambah' : 'Simpan perubahan'}</button>
          {idEdit !== null && (
            <button type="button" onClick={batal}>Batal</button>
          )}
        </form>
      )}
      {acara.map((a) => (
        <div className="baris" key={a.id}>
          <strong>{a.jam?.slice(0, 5)}</strong>
          <div>
            {a.kegiatan}<br />
            <small>{a.petugas || '-'}</small>
          </div>
          {bisaUbah && (
            <>
              <button onClick={() => edit(a)}>Edit</button>
              <button onClick={() => hapus(a)}>Hapus</button>
            </>
          )}
        </div>
      ))}
    </section>
  )
}