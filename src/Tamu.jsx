import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { judul, nomorWa, barisKeTamu, bacaExcel, simpanExcel } from './tamuData'

const kosong = { nama: '', kelompok: '', pihak: '', whatsapp: '', jumlah: '1',
  status_undangan: 'belum', status_rsvp: 'belum', jumlah_hadir: '' }
const rsvp = { belum: 'Belum konfirmasi', hadir: 'Hadir', tidak: 'Tidak hadir' }
const undangan = { belum: 'Belum dikirim', terkirim: 'Terkirim' }
const sisi = { pria: 'Pihak pria', wanita: 'Pihak wanita' }
const pesanAwal = 'Halo {nama}, kami mengundang Anda ke pernikahan kami. Detail undangan: {link}'
const pilihan = (daftar) => Object.entries(daftar).map(([nilai, label]) => (
  <option key={nilai} value={nilai}>{label}</option>
))
const gayaArea = { width: '100%', font: 'inherit', padding: 12,
  borderRadius: 12, border: '1px solid #c9d5c4' }
const jumlahkan = (rows, ambil) => rows.reduce((t, r) => t + (ambil(r) || 0), 0)

export default function Tamu({ role }) {
  const [tamu, setTamu] = useState(null)
  const [atur, setAtur] = useState({ link_undangan: '', pesan_undangan: pesanAwal })
  const [form, setForm] = useState(kosong)
  const [idEdit, setIdEdit] = useState(null)
  const [cari, setCari] = useState('')
  const [saring, setSaring] = useState('semua')
  const [impor, setImpor] = useState(null)
  const [pesan, setPesan] = useState('')
  const [versi, setVersi] = useState(0)
  const admin = role === 'admin'
  const bisaUbah = admin || role === 'keluarga'

  useEffect(() => {
    supabase.from('guests').select('*').order('nama')
      .then(({ data, error }) => {
        if (error) setPesan('Gagal: ' + error.message)
        else setTamu(data)
      })
  }, [versi])

  useEffect(() => {
    supabase.from('wedding').select('link_undangan, pesan_undangan')
      .eq('id', 1).maybeSingle().then(({ data }) => {
        if (data) {
          setAtur({ link_undangan: data.link_undangan || '',
            pesan_undangan: data.pesan_undangan || pesanAwal })
        }
      })
  }, [])

  const jalankan = async (query, sukses = '') => {
    const { error } = await query
    setPesan(error ? 'Gagal: ' + error.message : sukses)
    setVersi((v) => v + 1)
    return !error
  }
  const ubah = (id, isian) => jalankan(supabase.from('guests').update(isian).eq('id', id))

  const batal = () => {
    setIdEdit(null)
    setForm(kosong)
    setPesan('')
  }

  const edit = (t) => {
    setIdEdit(t.id)
    setForm(Object.fromEntries(
      Object.keys(kosong).map((k) => [k, String(t[k] ?? kosong[k])])))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const simpan = async (e) => {
    e.preventDefault()
    const wa = nomorWa(form.whatsapp)
    if (form.whatsapp.trim() && !wa) return setPesan('Nomor WhatsApp tidak valid.')
    const isian = {
      ...form,
      nama: form.nama.trim(),
      kelompok: form.kelompok.trim() || null,
      pihak: form.pihak || null,
      whatsapp: wa || null,
      jumlah: Number(form.jumlah),
      jumlah_hadir: form.jumlah_hadir === '' ? null : Number(form.jumlah_hadir),
    }
    const ok = await jalankan(idEdit === null
      ? supabase.from('guests').insert(isian)
      : supabase.from('guests').update(isian).eq('id', idEdit))
    if (ok) {
      setIdEdit(null)
      setForm(kosong)
    }
  }

  const hapus = async (t) => {
    if (!window.confirm(`Hapus "${t.nama}"?`)) return
    const ok = await jalankan(supabase.from('guests').delete().eq('id', t.id))
    if (ok && t.id === idEdit) batal()
  }

  const simpanAtur = async (e) => {
    e.preventDefault()
    const { error } = await supabase.from('wedding').upsert({ id: 1, ...atur })
    setPesan(error ? 'Gagal: ' + error.message : 'Pengaturan undangan tersimpan.')
  }

  const kirim = (t) => {
    const link = atur.link_undangan.trim()
      .replaceAll('{nama}', encodeURIComponent(t.nama))
    const teks = atur.pesan_undangan
      .replaceAll('{nama}', () => t.nama).replaceAll('{link}', () => link)
    window.open(`https://wa.me/${t.whatsapp}?text=${encodeURIComponent(teks)}`,
      '_blank', 'noopener')
    ubah(t.id, { status_undangan: 'terkirim' })
  }

  const pilihFile = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try {
      setImpor(barisKeTamu(await bacaExcel(file), tamu))
      setPesan('')
    } catch {
      setPesan('Gagal: file tidak bisa dibaca. Gunakan format .xlsx.')
    }
  }

  const simpanImpor = async () => {
    const ok = await jalankan(supabase.from('guests').insert(impor.baru),
      `${impor.baru.length} tamu ditambahkan.`)
    if (ok) setImpor(null)
  }

  const ekspor = () => simpanExcel('daftar-tamu.xlsx',
    [...judul, 'Status Undangan', 'RSVP', 'Jumlah Hadir'],
    tamu.map((t) => [t.nama, t.kelompok, t.pihak, t.whatsapp, t.jumlah,
      undangan[t.status_undangan], rsvp[t.status_rsvp || 'belum'], t.jumlah_hadir]))

  if (!tamu) return <p>{pesan || 'Memuat tamu...'}</p>

  const isi = (kolom) => (e) => setForm({ ...form, [kolom]: e.target.value })
  const kata = cari.trim().toLowerCase()
  const tampil = tamu.filter((t) =>
    (saring === 'semua' || t.pihak === saring || t.status_undangan === saring ||
      (t.status_rsvp || 'belum') === saring) &&
    [t.nama, t.kelompok, t.whatsapp].join(' ').toLowerCase().includes(kata))
  const hadir = jumlahkan(tamu.filter((t) => t.status_rsvp === 'hadir'),
    (t) => t.jumlah_hadir ?? t.jumlah)

  return (
    <section>
      <h2>{idEdit === null ? 'Tamu' : 'Edit Tamu'}</h2>
      <p>{tamu.length} undangan · {jumlahkan(tamu, (t) => t.jumlah)} orang · {hadir} hadir<br />
        {tamu.filter((t) => t.status_undangan === 'terkirim').length} undangan terkirim</p>
      {pesan && <p role="status">{pesan}</p>}

      {admin && (
        <details className="kartu" style={{ marginBottom: 16, textAlign: 'left' }}>
          <summary>Pengaturan undangan WhatsApp</summary>
          <form className="isian" onSubmit={simpanAtur}>
            <input type="url" placeholder="Link undangan (https://...)" value={atur.link_undangan}
              onChange={(e) => setAtur({ ...atur, link_undangan: e.target.value })} />
            <textarea rows="5" aria-label="Isi pesan" style={gayaArea} value={atur.pesan_undangan}
              onChange={(e) => setAtur({ ...atur, pesan_undangan: e.target.value })} />
            <small>{'{nama}'} diganti nama tamu, {'{link}'} diganti link undangan.</small>
            <button>Simpan pengaturan</button>
          </form>
        </details>
      )}

      {bisaUbah && (
        <form className="isian" onSubmit={simpan}>
          <input placeholder="Nama tamu" value={form.nama} onChange={isi('nama')} required />
          <input placeholder="Kategori (mis. Keluarga, Teman)" value={form.kelompok}
            onChange={isi('kelompok')} />
          <select aria-label="Pihak pengantin" value={form.pihak} onChange={isi('pihak')}>
            <option value="">Pihak pengantin</option>
            {pilihan(sisi)}
          </select>
          <input type="tel" placeholder="Nomor WhatsApp (08...)" value={form.whatsapp}
            onChange={isi('whatsapp')} />
          <input type="number" min="1" placeholder="Jumlah orang diundang" value={form.jumlah}
            aria-label="Jumlah orang diundang" onChange={isi('jumlah')} required />
          <select aria-label="Status undangan" value={form.status_undangan}
            onChange={isi('status_undangan')}>
            {pilihan(undangan)}
          </select>
          <select aria-label="RSVP" value={form.status_rsvp} onChange={isi('status_rsvp')}>
            {pilihan(rsvp)}
          </select>
          <input type="number" min="0" placeholder="Jumlah yang hadir" value={form.jumlah_hadir}
            onChange={isi('jumlah_hadir')} />
          <button>{idEdit === null ? 'Tambah' : 'Simpan perubahan'}</button>
          {idEdit !== null && <button type="button" onClick={batal}>Batal</button>}
        </form>
      )}

      {bisaUbah && (
        <div className="menu-lain">
          <button onClick={() => simpanExcel('template-tamu.xlsx', judul, [])}>
            Unduh template Excel
          </button>
          <label>Import dari Excel
            <input type="file" accept=".xlsx" onChange={pilihFile} style={{ width: '100%' }} />
          </label>
          <button onClick={ekspor} disabled={!tamu.length}>Export ke Excel</button>
        </div>
      )}

      {impor && (
        <div className="kartu" style={{ textAlign: 'left', marginBottom: 16 }}>
          <strong>Pratinjau: {impor.baru.length} tamu baru</strong>
          {impor.baru.slice(0, 5).map((t, i) => (
            <p key={i}>{t.nama} · {t.whatsapp || 'tanpa nomor'} · {t.jumlah} orang</p>
          ))}
          {impor.baru.length > 5 && <p>...dan {impor.baru.length - 5} lainnya</p>}
          {impor.catatan.map((c) => <p key={c}><small>{c}</small></p>)}
          <div className="tombol-form">
            <button onClick={simpanImpor} disabled={!impor.baru.length}>Simpan</button>
            <button onClick={() => setImpor(null)}>Batal</button>
          </div>
        </div>
      )}

      <div className="filter-bar">
        <input type="search" aria-label="Cari tamu" placeholder="Cari nama atau nomor..."
          value={cari} onChange={(e) => setCari(e.target.value)} />
        <select aria-label="Filter tamu" value={saring}
          onChange={(e) => setSaring(e.target.value)}>
          <option value="semua">Semua</option>
          {pilihan(sisi)}
          <option value="terkirim">Sudah dikirim</option>
          <option value="hadir">Hadir</option>
          <option value="tidak">Tidak hadir</option>
        </select>
      </div>
      {tampil.length === 0 && <p>Tidak ada tamu.</p>}

      {tampil.map((t) => (
        <div className="baris" key={t.id}>
          <div>
            <strong>{t.nama}</strong><br />
            <small>{[t.kelompok, sisi[t.pihak], `${t.jumlah} orang`].filter(Boolean).join(' · ')}</small><br />
            <small>{t.whatsapp ? `+${t.whatsapp}` : 'Tanpa nomor'} · {undangan[t.status_undangan]}</small>
          </div>
          <select aria-label={`RSVP ${t.nama}`} value={t.status_rsvp || 'belum'}
            disabled={!bisaUbah} onChange={(e) => ubah(t.id, { status_rsvp: e.target.value })}>
            {pilihan(rsvp)}
          </select>
          {bisaUbah && (
            <>
              <button onClick={() => kirim(t)}
                disabled={!t.whatsapp || !atur.link_undangan.trim()}>
                Kirim WhatsApp
              </button>
              <button onClick={() => edit(t)}>Edit</button>
              <button onClick={() => hapus(t)}>Hapus</button>
            </>
          )}
        </div>
      ))}
    </section>
  )
}
