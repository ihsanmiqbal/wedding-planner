import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const kosong = { email: '', nama: '', role: 'keluarga' }
const peran = ['admin', 'keluarga', 'lihat']

export default function Anggota({ emailSaya }) {
  const [daftar, setDaftar] = useState([])
  const [baru, setBaru] = useState(kosong)
  const [pesan, setPesan] = useState('')
  const [versi, setVersi] = useState(0)

  useEffect(() => {
    supabase.from('members').select('email, nama, role').order('nama')
      .then(({ data, error }) => {
        if (error) setPesan(error.message)
        else setDaftar(data)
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
    const ok = await jalankan(supabase.from('members').insert({
      email: baru.email.trim().toLowerCase(),
      nama: baru.nama.trim(),
      role: baru.role,
    }))
    if (ok) setBaru(kosong)
  }

  const isi = (kolom) => (e) => setBaru({ ...baru, [kolom]: e.target.value })
  const pilihan = peran.map((p) => <option key={p} value={p}>{p}</option>)

  return (
    <section>
      <h2>Anggota</h2>
      {pesan && <p>Gagal: {pesan}</p>}
      <form className="isian" onSubmit={tambah}>
        <input type="email" placeholder="Email Google" value={baru.email}
          onChange={isi('email')} required />
        <input placeholder="Nama" value={baru.nama}
          onChange={isi('nama')} required />
        <select aria-label="Peran" value={baru.role} onChange={isi('role')}>
          {pilihan}
        </select>
        <button>Tambah</button>
      </form>
      {daftar.map((a) => {
        const saya = a.email === emailSaya
        return (
          <div className="baris" key={a.email}>
            <div>
              <strong>{a.nama}</strong>{saya && ' (Anda)'}<br />
              <small>{a.email}</small>
            </div>
            <select value={a.role} disabled={saya}
              onChange={(e) => {
                const role = e.target.value
                if (window.confirm(`Ubah peran ${a.nama} menjadi ${role}?`)) {
                  jalankan(supabase.from('members')
                    .update({ role }).eq('email', a.email))
                }
              }}>
              {pilihan}
            </select>
            {!saya && (
              <button onClick={() => window.confirm(`Hapus ${a.nama}?`) &&
                jalankan(supabase.from('members').delete().eq('email', a.email))}>
                Hapus
              </button>
            )}
          </div>
        )
      })}
    </section>
  )
}