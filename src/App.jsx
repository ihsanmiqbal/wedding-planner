import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import Dashboard from './Dashboard'

export default function App() {
  const [session, setSession] = useState(null)
  const [anggota, setAnggota] = useState(undefined)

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
  return (
    <main>
      <h1>Wedding Planner</h1>
      <p>{anggota ? `Halo, ${anggota.nama} (${anggota.role})`
        : `${email} belum terdaftar.`}</p>
      <button onClick={keluar}>Keluar</button>
    </main>
  )
}