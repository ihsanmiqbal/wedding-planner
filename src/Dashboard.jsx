import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const rupiah = (n) => 'Rp' + n.toLocaleString('id-ID')
const total = (rows, kolom) => rows.reduce((t, r) => t + Number(r[kolom] || 0), 0)

function hitungMundur(tanggal) {
  if (!tanggal) return 'Tanggal belum diisi'
  const hariIni = new Date()
  hariIni.setHours(0, 0, 0, 0)
  const sisa = Math.round((new Date(tanggal + 'T00:00:00') - hariIni) / 86400000)
  if (sisa > 0) return `${sisa} hari lagi`
  return sisa === 0 ? 'Hari ini!' : 'Acara sudah lewat'
}

export default function Dashboard({ role }) {
  const [data, setData] = useState(null)
  const [form, setForm] = useState(null)
  const [pesan, setPesan] = useState('')
  const [versi, setVersi] = useState(0)

  useEffect(() => {
    Promise.all([
      supabase.from('wedding').select('*').limit(1).maybeSingle(),
      supabase.from('tasks').select('selesai'),
      supabase.from('guests').select('jumlah'),
      role === 'admin'
        ? supabase.from('budget_items').select('rencana, realisasi')
        : Promise.resolve({ data: [] }),
    ]).then(([w, t, g, b]) => {
      const error = w.error || t.error || g.error || b.error
      setData(error ? { error: error.message }
        : { wedding: w.data, tasks: t.data, guests: g.data, budget: b.data })
    })
  }, [role, versi])

  if (!data) return <p>Memuat dashboard...</p>
  if (data.error) return <p>Gagal memuat: {data.error}</p>

  const { wedding, tasks, guests, budget } = data
  const selesai = tasks.filter((t) => t.selesai).length
  const persen = tasks.length ? Math.round((selesai / tasks.length) * 100) : 0

  const bukaForm = () => setForm({
    nama_pasangan: wedding?.nama_pasangan || '',
    tanggal: wedding?.tanggal || '',
    lokasi: wedding?.lokasi || '',
  })

  const isi = (kolom) => (e) => setForm({ ...form, [kolom]: e.target.value })

  const simpan = async (e) => {
    e.preventDefault()
    const { error } = await supabase.from('wedding').upsert({
      id: wedding?.id ?? 1,
      nama_pasangan: form.nama_pasangan.trim(),
      tanggal: form.tanggal || null,
      lokasi: form.lokasi.trim() || null,
    })
    if (error) return setPesan(error.message)
    setPesan('')
    setForm(null)
    setVersi((v) => v + 1)
  }

  return (
    <section className="dashboard">
      <div className="hero lebar">
        <div className="nama">{wedding?.nama_pasangan || 'Pernikahan Kami'}</div>
        <div className="angka">{hitungMundur(wedding?.tanggal)}</div>
        <div>{wedding?.lokasi}</div>
        {role === 'admin' && !form && (
          <p><button onClick={bukaForm}>Ubah data</button></p>
        )}
      </div>

      {form && (
        <form className="isian lebar" onSubmit={simpan}>
          <input placeholder="Nama pasangan" value={form.nama_pasangan}
            onChange={isi('nama_pasangan')} required />
          <input type="date" aria-label="Tanggal pernikahan" value={form.tanggal}
            onChange={isi('tanggal')} />
          <input placeholder="Lokasi" value={form.lokasi} onChange={isi('lokasi')} />
          <button>Simpan</button>
          <button type="button" onClick={() => { setForm(null); setPesan('') }}>
            Batal
          </button>
          {pesan && <p>Gagal: {pesan}</p>}
        </form>
      )}

      <div className="kartu lebar">
        <h2>Persiapan</h2>
        <p className="besar">{persen}%</p>
        <div className="progres"><div style={{ width: `${persen}%` }} /></div>
        <p>{selesai} dari {tasks.length} tugas selesai</p>
      </div>
      <div className="kartu">
        <h2>Tamu</h2>
        <p className="besar">{total(guests, 'jumlah')}</p>
        <p>orang</p>
      </div>
      {role === 'admin' && (
        <div className="kartu">
          <h2>Terpakai</h2>
          <p className="besar">{rupiah(total(budget, 'realisasi'))}</p>
          <p>dari {rupiah(total(budget, 'rencana'))}</p>
        </div>
      )}
    </section>
  )
}