import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const kosong = { jam: '', kegiatan: '', petugas: '' }

export default function Acara({ role }) {
  const [acara, setAcara] = useState([])
  const [baru, setBaru] = useState(kosong)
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

  const tambah = async (e) => {
    e.preventDefault()
    const ok = await jalankan(supabase.from('events').insert({
      jam: baru.jam,
      kegiatan: baru.kegiatan.trim(),
      petugas: baru.petugas.trim() || null,
    }))
    if (ok) setBaru(kosong)
  }

  const isi = (kolom) => (e) => setBaru({ ...baru, [kolom]: e.target.value })

  return (
    <section>
      <h2>Susunan Acara</h2>
      {pesan && <p>Gagal: {pesan}</p>}
      {bisaUbah && (
        <form className="isian" onSubmit={tambah}>
          <input type="time" aria-label="Jam" value={baru.jam}
            onChange={isi('jam')} required />
          <input placeholder="Kegiatan (mis. Akad nikah)" value={baru.kegiatan}
            onChange={isi('kegiatan')} required />
          <input placeholder="Petugas" value={baru.petugas}
            onChange={isi('petugas')} />
          <button>Tambah</button>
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
            <button onClick={() => window.confirm(`Hapus "${a.kegiatan}"?`) &&
              jalankan(supabase.from('events').delete().eq('id', a.id))}>
              Hapus
            </button>
          )}
        </div>
      ))}
    </section>
  )
}