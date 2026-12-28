import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import Dashboard from './Dashboard'
import Checklist from './Checklist'
import Tamu from './Tamu'
import Anggaran from './Anggaran'
import Vendor from './Vendor'
import Acara from './Acara'
import Anggota from './Anggota'
import Profil from './Profil'

const kelopak = [
  [5, 28, '#8FAF8F', 1, 13], [20, 18, '#E7B8B0', 6, 17],
  [38, 36, '#B9CDB3', 9, 19], [55, 20, '#E7B8B0', 3, 12],
  [70, 30, '#8FAF8F', 11, 16], [88, 22, '#D9C58F', 7, 14],
  [30, 16, '#D9C58F', 12, 15], [80, 40, '#B9CDB3', 2, 21],
]

const latar = kelopak.map(([kiri, ukuran, warna, tunda, durasi]) => (
  <span key={kiri} className="kelopak" aria-hidden="true"
    style={{ left: `${kiri}%`, width: ukuran, height: ukuran, background: warna,
      animationDelay: `-${tunda}s`, animationDuration: `${durasi}s` }} />
))

const semuaHalaman = ['dashboard', 'checklist', 'tamu', 'lainnya', 'acara',
  'anggaran', 'vendor', 'anggota', 'profil']

// Halaman aktif disimpan di alamat (#tamu), jadi tetap sama saat dimuat ulang.
function bacaHalaman() {
  const nama = window.location.hash.slice(1)
  return semuaHalaman.includes(nama) ? nama : 'dashboard'
}

export default function App() {
  const [session, setSession] = useState(null)
  const [anggota, setAnggota] = useState(undefined)
  const [tujuan, setTujuan] = useState(bacaHalaman)

  useEffect(() => {
    const ubah = () => {
      setTujuan(bacaHalaman())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', ubah)
    return () => window.removeEventListener('hashchange', ubah)
  }, [])

  const setHalaman = (nama) => {
    window.location.hash = nama
  }

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const email = session?.user.email?.toLowerCase()

  useEffect(() => {
    if (!email) return
    supabase.from('members').select('nama, role').eq('email', email)
      .maybeSingle().then(({ data }) => setAnggota(data))
  }, [email])

  const masuk = () => supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin + import.meta.env.BASE_URL },
  })
  const keluar = () => supabase.auth.signOut()

  if (!session) return (
    <>
      {latar}
      <main>
        <h1>Wedding Planner</h1>
        <p>Rencana hari bahagia kita</p>
        <button onClick={masuk}>Masuk dengan Google</button>
      </main>
    </>
  )
  if (anggota === undefined) return <main>Memuat...</main>
  if (!anggota) return (
    <main>
      <p>{email} belum terdaftar.</p>
      <button onClick={keluar}>Keluar</button>
    </main>
  )

  const admin = anggota.role === 'admin'
  const utama = [['dashboard', 'Beranda'], ['checklist', 'Tugas'],
    ['tamu', 'Tamu'], ['lainnya', 'Lainnya']]
  const lain = [['profil', 'Profil Pernikahan'], ['acara', 'Susunan Acara'],
    ...(admin ? [['anggaran', 'Anggaran'], ['vendor', 'Vendor'], ['anggota', 'Anggota']] : [])]
  const khususAdmin = ['anggaran', 'vendor', 'anggota']
  const halaman = !admin && khususAdmin.includes(tujuan) ? 'dashboard' : tujuan
  const aktif = utama.some(([id]) => id === halaman) ? halaman : 'lainnya'

  return (
    <>
      {latar}
      <main>
        <h1>Wedding Planner</h1>
        <p>Halo, {anggota.nama} ({anggota.role})</p>
        {halaman === 'dashboard' && <Dashboard role={anggota.role} />}
        {halaman === 'checklist' && <Checklist role={anggota.role} />}
        {halaman === 'tamu' && <Tamu role={anggota.role} />}
        {halaman === 'profil' && <Profil role={anggota.role} />}
        {halaman === 'acara' && <Acara role={anggota.role} />}
        {halaman === 'anggaran' && admin && <Anggaran />}
        {halaman === 'vendor' && admin && <Vendor />}
        {halaman === 'anggota' && admin && <Anggota emailSaya={email} />}
        {halaman === 'lainnya' && (
          <div className="menu-lain">
            {lain.map(([id, label]) => (
              <button key={id} onClick={() => setHalaman(id)}>{label}</button>
            ))}
            <button onClick={keluar}>Keluar</button>
          </div>
        )}
      </main>
      <nav className="nav-bawah">
        {utama.map(([id, label]) => (
          <button key={id} className={aktif === id ? 'aktif' : ''}
            onClick={() => setHalaman(id)}>{label}</button>
        ))}
      </nav>
    </>
  )
}
