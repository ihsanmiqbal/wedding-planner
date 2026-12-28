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
  }, [role])

  if (!data) return <p>Memuat dashboard...</p>
  if (data.error) return <p>Gagal memuat: {data.error}</p>

  const { wedding, tasks, guests, budget } = data
  const selesai = tasks.filter((t) => t.selesai).length
  const persen = tasks.length ? Math.round((selesai / tasks.length) * 100) : 0

  const nama = [wedding?.nama_pria, wedding?.nama_wanita].filter(Boolean).join(' & ')

  return (
    <section className="dashboard">
      <div className="hero lebar">
        <div className="nama">{nama || wedding?.nama_pasangan || 'Pernikahan Kami'}</div>
        <div className="angka">{hitungMundur(wedding?.tanggal)}</div>
        <div>{wedding?.lokasi_resepsi || wedding?.lokasi_akad || wedding?.lokasi}</div>
        <p><button onClick={() => { window.location.hash = 'profil' }}>
          Profil pernikahan
        </button></p>
      </div>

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
