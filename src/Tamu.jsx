import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const kosong = { nama: '', kelompok: '', jumlah: 1 }
const status = { belum: 'Belum konfirmasi', hadir: 'Hadir', tidak: 'Tidak hadir' }

export default function Tamu({ role }) {
  const [tamu, setTamu] = useState([])
  const [baru, setBaru] = useState(kosong)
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

  const tambah = async (e) => {
    e.preventDefault()
    const ok = await jalankan(supabase.from('guests').insert({
      nama: baru.nama.trim(),
      kelompok: baru.kelompok.trim() || null,
      jumlah: Number(baru.jumlah),
    }))
    if (ok) setBaru(kosong)
  }

  const isi = (kolom) => (e) => setBaru({ ...baru, [kolom]: e.target.value })
  const orang = (rows) => rows.reduce((t, r) => t + (r.jumlah || 0), 0)

  return (
    <section>
      <h2>Tamu</h2>
      <p>Total {orang(tamu)} orang, hadir {orang(tamu.filter((t) => t.status_rsvp === 'hadir'))}</p>
      {pesan && <p>Gagal: {pesan}</p>}
      {bisaUbah && (
        <form className="isian" onSubmit={tambah}>
          <input placeholder="Nama tamu" value={baru.nama}
            onChange={isi('nama')} required />
          <input placeholder="Kelompok (mis. Keluarga, Teman)" value={baru.kelompok}
            onChange={isi('kelompok')} />
          <input type="number" min="1" aria-label="Jumlah orang" value={baru.jumlah}
            onChange={isi('jumlah')} required />
          <button>Tambah</button>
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
            onChange={(e) => jalankan(supabase.from('guests')
              .update({ status_rsvp: e.target.value }).eq('id', t.id))}>
            {Object.entries(status).map(([nilai, label]) => (
              <option key={nilai} value={nilai}>{label}</option>
            ))}
          </select>
          {bisaUbah && (
            <button onClick={() => window.confirm(`Hapus "${t.nama}"?`) &&
              jalankan(supabase.from('guests').delete().eq('id', t.id))}>
              Hapus
            </button>
          )}
        </div>
      ))}
    </section>
  )
}