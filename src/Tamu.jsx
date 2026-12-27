import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const kosong = { nama: '', kelompok: '', jumlah: 1 }
const status = { belum: 'Belum konfirmasi', hadir: 'Hadir', tidak: 'Tidak hadir' }

export default function Tamu({ role }) {
  const [tamu, setTamu] = useState([])
  const [form, setForm] = useState(kosong)
  const [idEdit, setIdEdit] = useState(null)
  const [pesan, setPesan] = useState('')
  const [versi, setVersi] = useState(0)
  const bisaUbah = role === 'admin' || role === 'keluarga'

  useEffect(() => {
    supabase.from('guests').select('*').order('nama')
      .then(({ data, error }) => {
        if (error) setPesan(error.message)
        else setTamu(data)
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
      nama: t.nama || '',
      kelompok: t.kelompok || '',
      jumlah: t.jumlah ?? 1,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const simpan = async (e) => {
    e.preventDefault()
    const isian = {
      nama: form.nama.trim(),
      kelompok: form.kelompok.trim() || null,
      jumlah: Number(form.jumlah),
    }
    const ok = await jalankan(idEdit === null
      ? supabase.from('guests').insert(isian)
      : supabase.from('guests').update(isian).eq('id', idEdit))
    if (ok) batal()
  }

  const hapus = async (t) => {
    if (!window.confirm(`Hapus "${t.nama}"?`)) return
    const ok = await jalankan(supabase.from('guests').delete().eq('id', t.id))
    if (ok && t.id === idEdit) batal()
  }

  const isi = (kolom) => (e) => setForm({ ...form, [kolom]: e.target.value })
  const orang = (rows) => rows.reduce((t, r) => t + (r.jumlah || 0), 0)

  return (
    <section>
      <h2>{idEdit === null ? 'Tamu' : 'Edit Tamu'}</h2>
      <p>Total {orang(tamu)} orang, hadir {orang(tamu.filter((t) => t.status_rsvp === 'hadir'))}</p>
      {pesan && <p>Gagal: {pesan}</p>}
      {bisaUbah && (
        <form className="isian" onSubmit={simpan}>
          <input placeholder="Nama tamu" value={form.nama}
            onChange={isi('nama')} required />
          <input placeholder="Kelompok (mis. Keluarga, Teman)" value={form.kelompok}
            onChange={isi('kelompok')} />
          <input type="number" min="1" aria-label="Jumlah orang" value={form.jumlah}
            onChange={isi('jumlah')} required />
          <button>{idEdit === null ? 'Tambah' : 'Simpan perubahan'}</button>
          {idEdit !== null && (
            <button type="button" onClick={batal}>Batal</button>
          )}
        </form>
      )}
      {tamu.map((t) => (
        <div className="baris" key={t.id}>
          <div>
            <strong>{t.nama}</strong>
            <br />
            <small>{t.kelompok || '-'} · {t.jumlah} orang</small>
          </div>
          <select value={t.status_rsvp || 'belum'} disabled={!bisaUbah}
            aria-label={`Status ${t.nama}`}
            onChange={(e) => jalankan(supabase.from('guests')
              .update({ status_rsvp: e.target.value }).eq('id', t.id))}>
            {Object.entries(status).map(([nilai, label]) => (
              <option key={nilai} value={nilai}>{label}</option>
            ))}
          </select>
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