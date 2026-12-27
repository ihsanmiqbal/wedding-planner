import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const kosong = { kategori: '', rencana: '', realisasi: '', jatuh_tempo: '' }
const rupiah = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID')

export default function Anggaran() {
  const [daftar, setDaftar] = useState([])
  const [form, setForm] = useState(kosong)
  const [idEdit, setIdEdit] = useState(null)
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

  const batal = () => {
    setIdEdit(null)
    setForm(kosong)
  }

  const edit = (b) => {
    setIdEdit(b.id)
    setForm({
      kategori: b.kategori || '',
      rencana: b.rencana ?? '',
      realisasi: b.realisasi ?? '',
      jatuh_tempo: b.jatuh_tempo || '',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const simpan = async (e) => {
    e.preventDefault()
    const isian = {
      kategori: form.kategori.trim(),
      rencana: Number(form.rencana),
      realisasi: Number(form.realisasi),
      jatuh_tempo: form.jatuh_tempo || null,
    }
    const ok = await jalankan(idEdit === null
      ? supabase.from('budget_items').insert(isian)
      : supabase.from('budget_items').update(isian).eq('id', idEdit))
    if (ok) batal()
  }

  const hapus = async (b) => {
    if (!window.confirm(`Hapus "${b.kategori}"?`)) return
    const ok = await jalankan(supabase.from('budget_items').delete().eq('id', b.id))
    if (ok && b.id === idEdit) batal()
  }

  const isi = (kolom) => (e) => setForm({ ...form, [kolom]: e.target.value })
  const total = (kolom) => daftar.reduce((t, r) => t + Number(r[kolom] || 0), 0)

  return (
    <section>
      <h2>{idEdit === null ? 'Anggaran' : 'Edit Anggaran'}</h2>
      <p>Rencana {rupiah(total('rencana'))}<br />
        Terpakai {rupiah(total('realisasi'))}<br />
        Sisa {rupiah(total('rencana') - total('realisasi'))}</p>
      {pesan && <p>Gagal: {pesan}</p>}
      <form className="isian" onSubmit={simpan}>
        <input placeholder="Kategori (mis. Katering)" value={form.kategori}
          onChange={isi('kategori')} required />
        <input type="number" min="0" placeholder="Rencana (Rp)" value={form.rencana}
          onChange={isi('rencana')} required />
        <input type="number" min="0" placeholder="Sudah dibayar (Rp)" value={form.realisasi}
          onChange={isi('realisasi')} />
        <input type="date" aria-label="Jatuh tempo" value={form.jatuh_tempo}
          onChange={isi('jatuh_tempo')} />
        <button>{idEdit === null ? 'Tambah' : 'Simpan perubahan'}</button>
        {idEdit !== null && (
          <button type="button" onClick={batal}>Batal</button>
        )}
      </form>
      {daftar.map((b) => (
        <div className="baris" key={b.id}>
          <div>
            <strong>{b.kategori}</strong><br />
            <small>Rencana {rupiah(b.rencana)}</small><br />
            <small>Dibayar {rupiah(b.realisasi)}</small><br />
            <small>{b.jatuh_tempo || 'Tanpa jatuh tempo'}</small>
          </div>
          <button onClick={() => edit(b)}>Edit</button>
          <button onClick={() => hapus(b)}>Hapus</button>
        </div>
      ))}
    </section>
  )
}