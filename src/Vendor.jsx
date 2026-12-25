import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const kosong = { nama: '', jenis: '', kontak: '', harga: '' }
const status = { survei: 'Survei', deal: 'Deal', lunas: 'Lunas', batal: 'Batal' }
const rupiah = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID')

export default function Vendor() {
  const [daftar, setDaftar] = useState([])
  const [baru, setBaru] = useState(kosong)
  const [pesan, setPesan] = useState('')
  const [versi, setVersi] = useState(0)

  useEffect(() => {
    supabase.from('vendors').select('*').order('jenis').order('nama')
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
    const ok = await jalankan(supabase.from('vendors').insert({
      nama: baru.nama.trim(),
      jenis: baru.jenis.trim() || null,
      kontak: baru.kontak.trim() || null,
      harga: Number(baru.harga),
      status: 'survei',
    }))
    if (ok) setBaru(kosong)
  }

  const isi = (kolom) => (e) => setBaru({ ...baru, [kolom]: e.target.value })

  return (
    <section>
      <h2>Vendor</h2>
      {pesan && <p>Gagal: {pesan}</p>}
      <form className="isian" onSubmit={tambah}>
        <input placeholder="Nama vendor" value={baru.nama}
          onChange={isi('nama')} required />
        <input placeholder="Jenis (mis. Katering, Foto)" value={baru.jenis}
          onChange={isi('jenis')} />
        <input placeholder="Kontak / No. WhatsApp" value={baru.kontak}
          onChange={isi('kontak')} />
        <input type="number" min="0" placeholder="Harga (Rp)" value={baru.harga}
          onChange={isi('harga')} />
        <button>Tambah</button>
      </form>
      {daftar.map((v) => (
        <div className="baris" key={v.id}>
          <div>
            <strong>{v.nama}</strong><br />
            <small>{v.jenis || '-'} · {rupiah(v.harga)}</small><br />
            <small>{v.kontak || '-'}</small>
          </div>
          <select value={v.status || 'survei'}
            onChange={(e) => jalankan(supabase.from('vendors')
              .update({ status: e.target.value }).eq('id', v.id))}>
            {Object.entries(status).map(([nilai, label]) => (
              <option key={nilai} value={nilai}>{label}</option>
            ))}
          </select>
          <button onClick={() => window.confirm(`Hapus "${v.nama}"?`) &&
            jalankan(supabase.from('vendors').delete().eq('id', v.id))}>
            Hapus
          </button>
        </div>
      ))}
    </section>
  )
}