import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import Dashboard from './Dashboard'
import Checklist from './Checklist'
import Tamu from './Tamu'
import Anggaran from './Anggaran'
import Vendor from './Vendor'
import Acara from './Acara'
import Anggota from './Anggota'

export default function App() {
  const [session, setSession] = useState(null)
  const [anggota, setAnggota] = useState(undefined)
  const [halaman, setHalaman] = useState('dashboard')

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
    <main>
      <h1>Wedding Planner</h1>
      <button onClick={masuk}>Masuk dengan Google</button>
    </main>
  )
  if (anggota === undefined) return <main>Memuat...</main>

  const admin = anggota?.role === 'admin'

  return (
    <main>
      <h1>Wedding Planner</h1>
      {anggota ? (
        <>
          <p>Halo, {anggota.nama} ({anggota.role})</p>
          <nav>
            <button onClick={() => setHalaman('dashboard')}>Dashboard</button>
            <button onClick={() => setHalaman('checklist')}>Checklist</button>
            <button onClick={() => setHalaman('tamu')}>Tamu</button>
            <button onClick={() => setHalaman('acara')}>Acara</button>
            {admin && <button onClick={() => setHalaman('anggaran')}>Anggaran</button>}
            {admin && <button onClick={() => setHalaman('vendor')}>Vendor</button>}
            {admin && <button onClick={() => setHalaman('anggota')}>Anggota</button>}
          </nav>
          {halaman === 'dashboard' && <Dashboard role={anggota.role} />}
          {halaman === 'checklist' && <Checklist role={anggota.role} />}
          {halaman === 'tamu' && <Tamu role={anggota.role} />}
          {halaman === 'acara' && <Acara role={anggota.role} />}
          {halaman === 'anggaran' && admin && <Anggaran />}
          {halaman === 'vendor' && admin && <Vendor />}
          {halaman === 'anggota' && admin && <Anggota emailSaya={email} />}
        </>
      ) : <p>{email} belum terdaftar.</p>}
      <button onClick={keluar}>Keluar</button>
    </main>
  )
}