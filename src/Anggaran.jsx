import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const kosong = { kategori: '', rencana: '', realisasi: '', jatuh_tempo: '' }
const rupiah = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID')

export default function Anggaran() {
  const [daftar, setDaftar] = useState([])
  const [baru, setBaru] = useState(kosong)
  const [pesan, setPesan] = useState('')
  const [versi, setVersi] = useState(0)

  useEffect(() => {
    supabase.from('budget_items').select('*').order('jatuh_tempo').order('id')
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
    const ok = await jalankan(supabase.from('budget_items').insert({
      kategori: baru.kategori.trim(),
      rencana: Number(baru.rencana),
      realisasi: Number(baru.realisasi),
      jatuh_tempo: baru.jatuh_tempo || null,
    }))
    if (ok) setBaru(kosong)
  }

  const isi = (kolom) => (e) => setBaru({ ...baru, [kolom]: e.target.value })
  const total = (kolom) => daftar.reduce((t, r) => t + Number(r[kolom] || 0), 0)

  return (
    <section>
      <h2>Anggaran</h2>
      <p>Rencana {rupiah(total('rencana'))}<br />
        Terpakai {rupiah(total('realisasi'))}<br />
        Sisa {rupiah(total('rencana') - total('realisasi'))}</p>
      {pesan && <p>Gagal: {pesan}</p>}
      <form className="isian" onSubmit={tambah}>
        <input placeholder="Kategori (mis. Katering)" value={baru.kategori}
          onChange={isi('kategori')} required />
        <input type="number" min="0" placeholder="Rencana (Rp)" value={baru.rencana}
          onChange={isi('rencana')} required />
        <input type="number" min="0" placeholder="Sudah dibayar (Rp)" value={baru.realisasi}
          onChange={isi('realisasi')} />
        <input type="date" aria-label="Jatuh tempo" value={baru.jatuh_tempo}
          onChange={isi('jatuh_tempo')} />
        <button>Tambah</button>
      </form>
      {daftar.map((b) => (
        <div className="baris" key={b.id}>
          <div>
            <strong>{b.kategori}</strong><br />
            <small>Rencana {rupiah(b.rencana)} · {b.jatuh_tempo || 'Tanpa jatuh tempo'}</small><br />
            <small>Dibayar (Rp): </small>
            <input type="number" min="0" key={b.realisasi} defaultValue={b.realisasi || 0}
              onBlur={(e) => Number(e.target.value) !== Number(b.realisasi) &&
                jalankan(supabase.from('budget_items')
                  .update({ realisasi: Number(e.target.value) }).eq('id', b.id))} />
          </div>
          <button onClick={() => window.confirm(`Hapus "${b.kategori}"?`) &&
            jalankan(supabase.from('budget_items').delete().eq('id', b.id))}>
            Hapus
          </button>
        </div>
      ))}
    </section>
  )
}