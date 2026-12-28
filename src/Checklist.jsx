import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const tahapan = [
  ['12b', '12 bulan sebelum'], ['10b', '10 bulan sebelum'],
  ['8b', '8 bulan sebelum'], ['6b', '6 bulan sebelum'],
  ['4b', '4 bulan sebelum'], ['3b', '3 bulan sebelum'],
  ['2b', '2 bulan sebelum'], ['1b', '1 bulan sebelum'],
  ['1m', '1 minggu sebelum'], ['h', 'Hari H'], ['', 'Tanpa tahapan'],
]
const daftarStatus = { belum: 'Belum', dikerjakan: 'Dikerjakan', selesai: 'Selesai' }
const daftarPrioritas = { tinggi: 'Tinggi', sedang: 'Sedang', rendah: 'Rendah' }
const kategoriSaran = ['Venue', 'Catering', 'Dekorasi', 'Makeup', 'Busana',
  'Dokumentasi', 'Undangan', 'Souvenir', 'Entertainment', 'Administrasi', 'Lain-lain']
const kosong = { judul: '', tahap: '', kategori: '', tenggat: '',
  penanggung_jawab: '', prioritas: 'sedang', status: 'belum', catatan: '' }
const pilihan = (daftar) => Object.entries(daftar).map(([nilai, label]) => (
  <option key={nilai} value={nilai}>{label}</option>
))
const persen = (rows) => (rows.length
  ? Math.round(rows.filter((t) => t.selesai).length / rows.length * 100) : 0)
const gayaArea = { width: '100%', font: 'inherit', padding: 12,
  borderRadius: 12, border: '1px solid #c9d5c4' }

export default function Checklist({ role }) {
  const [tugas, setTugas] = useState(null)
  const [form, setForm] = useState(kosong)
  const [idEdit, setIdEdit] = useState(null)
  const [cari, setCari] = useState('')
  const [saring, setSaring] = useState('semua')
  const [pesan, setPesan] = useState('')
  const [versi, setVersi] = useState(0)
  const bisaUbah = role === 'admin' || role === 'keluarga'

  useEffect(() => {
    supabase.from('tasks').select('*').order('tenggat').order('id')
      .then(({ data, error }) => {
        if (error) setPesan(error.message)
        else setTugas(data)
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
    setForm(Object.fromEntries(
      Object.keys(kosong).map((k) => [k, t[k] || kosong[k]])))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Kolom "selesai" tetap diisi karena dipakai dashboard.
  const ubahStatus = (t, status) => jalankan(supabase.from('tasks')
    .update({ status, selesai: status === 'selesai' }).eq('id', t.id))

  const simpan = async (e) => {
    e.preventDefault()
    const isian = Object.fromEntries(
      Object.entries(form).map(([k, v]) => [k, v.trim() || null]))
    isian.selesai = form.status === 'selesai'
    const ok = await jalankan(idEdit === null
      ? supabase.from('tasks').insert(isian)
      : supabase.from('tasks').update(isian).eq('id', idEdit))
    if (ok) batal()
  }

  const hapus = async (t) => {
    if (!window.confirm(`Hapus "${t.judul}"?`)) return
    const ok = await jalankan(supabase.from('tasks').delete().eq('id', t.id))
    if (ok && t.id === idEdit) batal()
  }

  if (!tugas) return <p>{pesan || 'Memuat checklist...'}</p>

  const isi = (kolom) => (e) => setForm({ ...form, [kolom]: e.target.value })
  const kata = cari.trim().toLowerCase()
  const tampil = tugas.filter((t) =>
    (saring === 'semua' || t.status === saring) &&
    [t.judul, t.kategori, t.penanggung_jawab, t.catatan]
      .join(' ').toLowerCase().includes(kata))

  return (
    <section>
      <h2>{idEdit === null ? 'Checklist' : 'Edit Tugas'}</h2>
      <p>Progress {persen(tugas)}% ({tugas.filter((t) => t.selesai).length} dari {tugas.length})</p>
      <div className="progres"><div style={{ width: `${persen(tugas)}%` }} /></div>
      {pesan && <p>Gagal: {pesan}</p>}

      {bisaUbah && (
        <form className="isian" onSubmit={simpan}>
          <input placeholder="Nama tugas" value={form.judul}
            onChange={isi('judul')} required />
          <select aria-label="Tahapan" value={form.tahap} onChange={isi('tahap')}>
            {tahapan.map(([nilai, label]) => (
              <option key={nilai} value={nilai}>{label}</option>
            ))}
          </select>
          <input placeholder="Kategori pekerjaan" list="kategori-tugas"
            value={form.kategori} onChange={isi('kategori')} />
          <datalist id="kategori-tugas">
            {kategoriSaran.map((k) => <option key={k} value={k} />)}
          </datalist>
          <input type="date" aria-label="Tenggat" value={form.tenggat}
            onChange={isi('tenggat')} />
          <input placeholder="Penanggung jawab" value={form.penanggung_jawab}
            onChange={isi('penanggung_jawab')} />
          <select aria-label="Prioritas" value={form.prioritas} onChange={isi('prioritas')}>
            {Object.entries(daftarPrioritas).map(([nilai, label]) => (
              <option key={nilai} value={nilai}>Prioritas {label.toLowerCase()}</option>
            ))}
          </select>
          <select aria-label="Status" value={form.status} onChange={isi('status')}>
            {pilihan(daftarStatus)}
          </select>
          <textarea rows="3" placeholder="Catatan" style={gayaArea}
            value={form.catatan} onChange={isi('catatan')} />
          <button>{idEdit === null ? 'Tambah' : 'Simpan perubahan'}</button>
          {idEdit !== null && (
            <button type="button" onClick={batal}>Batal</button>
          )}
        </form>
      )}

      <div className="filter-bar">
        <input type="search" aria-label="Cari tugas" placeholder="Cari tugas..."
          value={cari} onChange={(e) => setCari(e.target.value)} />
        <select aria-label="Filter status" value={saring}
          onChange={(e) => setSaring(e.target.value)}>
          <option value="semua">Semua status</option>
          {pilihan(daftarStatus)}
        </select>
      </div>
      {tampil.length === 0 && <p>Tidak ada tugas.</p>}

      {tahapan.map(([kode, label]) => {
        const isiTahap = tampil.filter((t) => (t.tahap || '') === kode)
        if (!isiTahap.length) return null
        const semua = tugas.filter((t) => (t.tahap || '') === kode)
        return (
          <div key={kode}>
            <h3>{label} · {persen(semua)}%</h3>
            {isiTahap.map((t) => (
              <div className="baris" key={t.id}>
                <div>
                  <strong>{t.judul}</strong><br />
                  <small>{[t.kategori, `Prioritas ${daftarPrioritas[t.prioritas].toLowerCase()}`]
                    .filter(Boolean).join(' · ')}</small><br />
                  <small>{t.tenggat || 'Tanpa tenggat'} · {t.penanggung_jawab || '-'}</small>
                  {t.catatan && <><br /><small>{t.catatan}</small></>}
                </div>
                <select aria-label={`Status ${t.judul}`} value={t.status}
                  disabled={!bisaUbah} onChange={(e) => ubahStatus(t, e.target.value)}>
                  {pilihan(daftarStatus)}
                </select>
                {bisaUbah && (
                  <>
                    <button onClick={() => edit(t)}>Edit</button>
                    <button onClick={() => hapus(t)}>Hapus</button>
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
