import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { nomorWa } from './tamuData'

const kosong = { nama: '', jenis: '', kontak: '', telepon: '', alamat: '',
  harga: '', harga_deal: '', status: 'survei', catatan: '' }
const daftarStatus = { survei: 'Survei', nego: 'Negosiasi', deal: 'Booked (DP/deal)',
  lunas: 'Lunas', batal: 'Batal' }
const kategori = ['Venue', 'Catering', 'Dekorasi', 'Makeup Artist', 'Fotografer',
  'Videografer', 'Busana', 'Entertainment', 'Undangan', 'Souvenir']
const pilihanStatus = Object.entries(daftarStatus).map(([nilai, label]) => (
  <option key={nilai} value={nilai}>{label}</option>
))
const angka = (teks) => teks.replace(/\D/g, '')
const titik = (teks) => (teks === '' ? '' : Number(teks).toLocaleString('id-ID'))
const rupiah = (n) => (n == null ? '-' : `Rp${Number(n).toLocaleString('id-ID')}`)
const nilai = (v) => v.harga_deal ?? v.harga ?? Infinity
const gayaArea = { width: '100%', font: 'inherit', padding: 12,
  borderRadius: 12, border: '1px solid #c9d5c4' }

export default function Vendor() {
  const [daftar, setDaftar] = useState(null)
  const [form, setForm] = useState(kosong)
  const [idEdit, setIdEdit] = useState(null)
  const [cari, setCari] = useState('')
  const [saring, setSaring] = useState('semua')
  const [jenis, setJenis] = useState('')
  const [pesan, setPesan] = useState('')
  const [versi, setVersi] = useState(0)

  useEffect(() => {
    supabase.from('vendors').select('*').order('jenis').order('nama')
      .then(({ data, error }) => {
        if (error) setPesan('Gagal: ' + error.message)
        else setDaftar(data)
      })
  }, [versi])

  const jalankan = async (query, sukses) => {
    const { error } = await query
    setPesan(error ? 'Gagal: ' + error.message : sukses)
    setVersi((v) => v + 1)
    return !error
  }

  const batal = () => {
    setIdEdit(null)
    setForm(kosong)
    setPesan('')
  }

  const edit = (v) => {
    setIdEdit(v.id)
    setForm(Object.fromEntries(
      Object.keys(kosong).map((k) => [k, String(v[k] ?? kosong[k])])))
    setPesan('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const simpan = async (e) => {
    e.preventDefault()
    const isian = Object.fromEntries(
      Object.entries(form).map(([k, v]) => [k, v.trim() || null]))
    isian.harga = form.harga === '' ? null : Number(form.harga)
    isian.harga_deal = form.harga_deal === '' ? null : Number(form.harga_deal)
    const ok = await jalankan(idEdit === null
      ? supabase.from('vendors').insert(isian)
      : supabase.from('vendors').update(isian).eq('id', idEdit),
    idEdit === null ? 'Vendor berhasil ditambahkan.' : 'Data vendor diperbarui.')
    if (ok) {
      setIdEdit(null)
      setForm(kosong)
    }
  }

  const hapus = async (v) => {
    if (!window.confirm(`Hapus vendor "${v.nama}"?`)) return
    const ok = await jalankan(supabase.from('vendors').delete().eq('id', v.id),
      'Vendor berhasil dihapus.')
    if (ok && v.id === idEdit) batal()
  }

  if (!daftar) return <p>{pesan || 'Memuat vendor...'}</p>

  const isi = (kolom) => (e) => setForm({ ...form, [kolom]: e.target.value })
  const isiHarga = (kolom) => (e) => setForm({ ...form, [kolom]: angka(e.target.value) })
  const semuaJenis = [...new Set(daftar.map((v) => v.jenis).filter(Boolean))].sort()
  const kata = cari.trim().toLowerCase()
  const tampil = daftar.filter((v) =>
    (saring === 'semua' || (v.status || 'survei') === saring) &&
    (!jenis || v.jenis === jenis) &&
    [v.nama, v.jenis, v.kontak, v.telepon, v.alamat, v.catatan]
      .join(' ').toLowerCase().includes(kata))
  // Saat satu kategori dipilih, vendor diurutkan dari harga termurah.
  if (jenis) tampil.sort((a, b) => nilai(a) - nilai(b))
  const booked = daftar.filter((v) => ['deal', 'lunas'].includes(v.status))

  return (
    <section>
      <h2>{idEdit === null ? 'Vendor' : 'Edit Vendor'}</h2>
      <p>{daftar.length} vendor · {booked.length} sudah dibooking<br />
        Nilai kesepakatan {rupiah(booked.reduce((t, v) => t + Number(v.harga_deal || 0), 0))}</p>
      {pesan && <p role="status">{pesan}</p>}

      <form className="isian" onSubmit={simpan}>
        <input placeholder="Nama vendor" value={form.nama} onChange={isi('nama')} required />
        <input placeholder="Kategori" list="kategori-vendor" value={form.jenis}
          onChange={isi('jenis')} />
        <datalist id="kategori-vendor">
          {kategori.map((k) => <option key={k} value={k} />)}
        </datalist>
        <input placeholder="Nama kontak" value={form.kontak} onChange={isi('kontak')} />
        <input type="tel" placeholder="Nomor telepon / WhatsApp" value={form.telepon}
          onChange={isi('telepon')} />
        <input placeholder="Alamat" value={form.alamat} onChange={isi('alamat')} />
        <input inputMode="numeric" placeholder="Harga penawaran (Rp)"
          value={titik(form.harga)} onChange={isiHarga('harga')} />
        <input inputMode="numeric" placeholder="Harga kesepakatan (Rp)"
          value={titik(form.harga_deal)} onChange={isiHarga('harga_deal')} />
        <select aria-label="Status booking" value={form.status} onChange={isi('status')}>
          {pilihanStatus}
        </select>
        <textarea rows="4" placeholder="Catatan meeting" style={gayaArea}
          value={form.catatan} onChange={isi('catatan')} />
        <button>{idEdit === null ? 'Tambah Vendor' : 'Simpan Perubahan'}</button>
        {idEdit !== null && <button type="button" onClick={batal}>Batal</button>}
      </form>

      <div className="filter-bar">
        <input type="search" aria-label="Cari vendor" placeholder="Cari vendor..."
          value={cari} onChange={(e) => setCari(e.target.value)} />
        <select aria-label="Filter status" value={saring}
          onChange={(e) => setSaring(e.target.value)}>
          <option value="semua">Semua status</option>
          {pilihanStatus}
        </select>
      </div>
      <select aria-label="Bandingkan kategori" value={jenis} style={{ width: '100%' }}
        onChange={(e) => setJenis(e.target.value)}>
        <option value="">Semua kategori (pilih satu untuk membandingkan)</option>
        {semuaJenis.map((k) => <option key={k} value={k}>{k}</option>)}
      </select>
      <p>Menampilkan {tampil.length} dari {daftar.length} vendor</p>

      {tampil.map((v, i) => (
        <div className="baris" key={v.id}>
          <div>
            <strong>{v.nama}</strong>
            {jenis && i === 0 && tampil.length > 1 && nilai(v) !== Infinity &&
              <small> · Termurah</small>}
            <br />
            <small>{v.jenis || 'Tanpa kategori'}</small><br />
            <small>Penawaran {rupiah(v.harga)} · Deal {rupiah(v.harga_deal)}</small><br />
            <small>{[v.kontak, v.telepon, v.alamat].filter(Boolean).join(' · ') || '-'}</small>
            {v.catatan && <><br /><small>{v.catatan}</small></>}
          </div>
          <select aria-label={`Status ${v.nama}`} value={v.status || 'survei'}
            onChange={(e) => jalankan(supabase.from('vendors')
              .update({ status: e.target.value }).eq('id', v.id), 'Status diperbarui.')}>
            {pilihanStatus}
          </select>
          {nomorWa(v.telepon) && (
            <button onClick={() => window.open(`https://wa.me/${nomorWa(v.telepon)}`,
              '_blank', 'noopener')}>
              WhatsApp
            </button>
          )}
          <button onClick={() => edit(v)}>Edit</button>
          <button onClick={() => hapus(v)}>Hapus</button>
        </div>
      ))}
    </section>
  )
}
