import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const bagian = [['akad', 'Akad Nikah'], ['resepsi', 'Resepsi'], ['', 'Belum dikelompokkan']]
const daftarStatus = { belum: 'Belum', berlangsung: 'Berlangsung', selesai: 'Selesai' }
const kosong = { jenis: 'akad', kegiatan: '', urutan: '', jam: '', jam_selesai: '',
  lokasi: '', petugas: '', catatan: '', status: 'belum' }
const pilihanStatus = Object.entries(daftarStatus).map(([nilai, label]) => (
  <option key={nilai} value={nilai}>{label}</option>
))
const jamPendek = (jam) => jam?.slice(0, 5) || ''
const gayaArea = { width: '100%', font: 'inherit', padding: 12,
  borderRadius: 12, border: '1px solid #c9d5c4' }

// Urutan manual didahulukan, sisanya menurut jam mulai.
const urutkan = (a, b) => (a.urutan ?? Infinity) - (b.urutan ?? Infinity) ||
  (a.jam || '99').localeCompare(b.jam || '99') || a.id - b.id

export default function Acara({ role }) {
  const [acara, setAcara] = useState(null)
  const [form, setForm] = useState(kosong)
  const [idEdit, setIdEdit] = useState(null)
  const [pesan, setPesan] = useState('')
  const [versi, setVersi] = useState(0)
  const bisaUbah = role === 'admin' || role === 'keluarga'

  useEffect(() => {
    supabase.from('events').select('*').then(({ data, error }) => {
      if (error) setPesan('Gagal: ' + error.message)
      else setAcara(data.sort(urutkan))
    })
  }, [versi])

  const jalankan = async (query) => {
    const { error } = await query
    setPesan(error ? 'Gagal: ' + error.message : '')
    setVersi((v) => v + 1)
    return !error
  }

  const batal = () => {
    setIdEdit(null)
    setForm(kosong)
    setPesan('')
  }

  const edit = (a) => {
    setIdEdit(a.id)
    setForm({
      ...Object.fromEntries(Object.keys(kosong).map((k) => [k, String(a[k] ?? '')])),
      jam: jamPendek(a.jam),
      jam_selesai: jamPendek(a.jam_selesai),
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const simpan = async (e) => {
    e.preventDefault()
    if (form.jam_selesai && form.jam_selesai < form.jam) {
      return setPesan('Waktu selesai lebih awal dari waktu mulai.')
    }
    const isian = Object.fromEntries(
      Object.entries(form).map(([k, v]) => [k, v.trim() || null]))
    isian.urutan = form.urutan ? Number(form.urutan) : null
    const jenis = form.jenis
    const ok = await jalankan(idEdit === null
      ? supabase.from('events').insert(isian)
      : supabase.from('events').update(isian).eq('id', idEdit))
    if (ok) {
      setIdEdit(null)
      setForm({ ...kosong, jenis })
    }
  }

  const hapus = async (a) => {
    if (!window.confirm(`Hapus "${a.kegiatan}"?`)) return
    const ok = await jalankan(supabase.from('events').delete().eq('id', a.id))
    if (ok && a.id === idEdit) batal()
  }

  if (!acara) return <p>{pesan || 'Memuat rundown...'}</p>

  const isi = (kolom) => (e) => setForm({ ...form, [kolom]: e.target.value })

  return (
    <section>
      <h2>{idEdit === null ? 'Susunan Acara' : 'Edit Acara'}</h2>
      {pesan && <p role="status">{pesan}</p>}
      {bisaUbah && (
        <form className="isian" onSubmit={simpan} style={{ textAlign: 'left' }}>
          <select aria-label="Bagian acara" value={form.jenis} onChange={isi('jenis')} required>
            <option value="" disabled>Pilih bagian</option>
            <option value="akad">Akad Nikah</option>
            <option value="resepsi">Resepsi</option>
          </select>
          <input placeholder="Nama agenda" value={form.kegiatan}
            onChange={isi('kegiatan')} required />
          <label>Waktu mulai
            <input type="time" value={form.jam} onChange={isi('jam')} required />
          </label>
          <label>Waktu selesai
            <input type="time" value={form.jam_selesai} onChange={isi('jam_selesai')} />
          </label>
          <input type="number" min="1" placeholder="Nomor urut (boleh kosong)"
            value={form.urutan} onChange={isi('urutan')} />
          <input placeholder="Lokasi" value={form.lokasi} onChange={isi('lokasi')} />
          <input placeholder="Penanggung jawab" value={form.petugas}
            onChange={isi('petugas')} />
          <textarea rows="3" placeholder="Catatan" style={gayaArea}
            value={form.catatan} onChange={isi('catatan')} />
          <select aria-label="Status pelaksanaan" value={form.status}
            onChange={isi('status')}>
            {pilihanStatus}
          </select>
          <button>{idEdit === null ? 'Tambah' : 'Simpan perubahan'}</button>
          {idEdit !== null && (
            <button type="button" onClick={batal}>Batal</button>
          )}
        </form>
      )}

      {bagian.map(([kode, label]) => {
        const daftar = acara.filter((a) => (a.jenis || '') === kode)
        if (!kode && !daftar.length) return null
        return (
          <div key={kode}>
            <h3>{label}</h3>
            {!daftar.length && <p>Belum ada agenda.</p>}
            {daftar.map((a, i) => (
              <div className="baris" key={a.id}>
                <div>
                  <small>{i + 1}. {jamPendek(a.jam)}
                    {a.jam_selesai && ` – ${jamPendek(a.jam_selesai)}`}</small><br />
                  <strong>{a.kegiatan}</strong><br />
                  <small>{[a.lokasi, a.petugas].filter(Boolean).join(' · ') || '-'}</small>
                  {a.catatan && <><br /><small>{a.catatan}</small></>}
                </div>
                <select aria-label={`Status ${a.kegiatan}`} value={a.status}
                  disabled={!bisaUbah}
                  onChange={(e) => jalankan(supabase.from('events')
                    .update({ status: e.target.value }).eq('id', a.id))}>
                  {pilihanStatus}
                </select>
                {bisaUbah && (
                  <>
                    <button onClick={() => edit(a)}>Edit</button>
                    <button onClick={() => hapus(a)}>Hapus</button>
                  </>
                )}
              </div>
            ))}
          </div>
        )
      })}
    </section>
  )
}
