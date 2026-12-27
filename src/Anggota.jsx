import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const kosong = { email: '', nama: '', role: 'keluarga' }
const peran = ['admin', 'keluarga', 'lihat']

export default function Anggota({ emailSaya }) {
  const [daftar, setDaftar] = useState([])
  const [baru, setBaru] = useState(kosong)
  const [pesan, setPesan] = useState('')
  const [jenisPesan, setJenisPesan] = useState('')
  const [versi, setVersi] = useState(0)
  const [editEmail, setEditEmail] = useState(null)

  useEffect(() => {
    supabase
      .from('members')
      .select('email, nama, role')
      .order('nama')
      .then(({ data, error }) => {
        if (error) {
          setPesan(error.message)
          setJenisPesan('gagal')
        } else {
          setDaftar(data)
        }
      })
  }, [versi])

  const jalankan = async (query, pesanBerhasil) => {
    const { error } = await query

    if (error) {
      setPesan(error.message)
      setJenisPesan('gagal')
    } else {
      setPesan(pesanBerhasil)
      setJenisPesan('berhasil')
    }

    setVersi((v) => v + 1)
    return !error
  }

  const simpan = async (e) => {
    e.preventDefault()

    const data = {
      email: baru.email.trim().toLowerCase(),
      nama: baru.nama.trim(),
      role: baru.role,
    }

    if (editEmail) {
      const ok = await jalankan(
        supabase.from('members').update(data).eq('email', editEmail),
        'Data anggota berhasil diperbarui.',
      )

      if (ok) {
        setBaru(kosong)
        setEditEmail(null)
      }
      return
    }

    const ok = await jalankan(
      supabase.from('members').insert(data),
      'Anggota berhasil ditambahkan.',
    )

    if (ok) setBaru(kosong)
  }

  const mulaiEdit = (anggota) => {
    setEditEmail(anggota.email)
    setBaru({
      email: anggota.email || '',
      nama: anggota.nama || '',
      role: anggota.role || 'keluarga',
    })
    setPesan('')
    setJenisPesan('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const batalEdit = () => {
    setEditEmail(null)
    setBaru(kosong)
    setPesan('')
    setJenisPesan('')
  }

  const isi = (kolom) => (e) => {
    setBaru({ ...baru, [kolom]: e.target.value })
  }

  const ubahPeran = async (anggota, role) => {
    if (!window.confirm(`Ubah peran ${anggota.nama} menjadi ${role}?`)) {
      return
    }

    await jalankan(
      supabase.from('members').update({ role }).eq('email', anggota.email),
      'Peran anggota berhasil diperbarui.',
    )
  }

  const hapus = async (anggota) => {
    if (!window.confirm(`Hapus ${anggota.nama}?`)) return

    const ok = await jalankan(
      supabase.from('members').delete().eq('email', anggota.email),
      'Anggota berhasil dihapus.',
    )

    if (ok && anggota.email === editEmail) batalEdit()
  }

  const pilihan = peran.map((p) => (
    <option key={p} value={p}>
      {p}
    </option>
  ))

  return (
    <section>
      <h2>{editEmail ? 'Edit Anggota' : 'Anggota'}</h2>

      {pesan && (
        <p className={`notifikasi ${jenisPesan}`}>
          {jenisPesan === 'gagal' ? `Gagal: ${pesan}` : pesan}
        </p>
      )}

      <form className="isian" onSubmit={simpan}>
        <input
          type="email"
          placeholder="Email Google"
          value={baru.email}
          onChange={isi('email')}
          disabled={!!editEmail}
          required
        />

        <input
          placeholder="Nama"
          value={baru.nama}
          onChange={isi('nama')}
          required
        />

        <select
          aria-label="Peran"
          value={baru.role}
          onChange={isi('role')}
        >
          {pilihan}
        </select>

        <button type="submit">
          {editEmail ? 'Simpan Perubahan' : 'Tambah'}
        </button>

        {editEmail && (
          <button type="button" onClick={batalEdit}>
            Batal
          </button>
        )}
      </form>

      {daftar.map((a) => {
        const saya = a.email === emailSaya

        return (
          <div className="baris" key={a.email}>
            <div>
              <strong>
                {a.nama}
                {saya && ' (Anda)'}
              </strong>
              <br />
              <small>{a.email}</small>
            </div>

            <select
              value={a.role}
              disabled={saya}
              onChange={(e) => ubahPeran(a, e.target.value)}
              aria-label={`Peran ${a.nama}`}
            >
              {pilihan}
            </select>

            {!saya && (
              <>
                <button type="button" onClick={() => mulaiEdit(a)}>
                  Edit
                </button>

                <button type="button" onClick={() => hapus(a)}>
                  Hapus
                </button>
              </>
            )}
          </div>
        )
      })}
    </section>
  )
}
