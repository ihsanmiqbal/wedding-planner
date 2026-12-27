import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const kosong = {
  email: '',
  nama: '',
  role: 'keluarga',
}

const peran = ['admin', 'keluarga', 'lihat']

export default function Anggota({ emailSaya }) {
  const [daftar, setDaftar] = useState([])
  const [baru, setBaru] = useState(kosong)
  const [pesan, setPesan] = useState('')
  const [jenisPesan, setJenisPesan] = useState('')
  const [versi, setVersi] = useState(0)
  const [editEmail, setEditEmail] = useState(null)
  const [cari, setCari] = useState('')
  const [filterPeran, setFilterPeran] = useState('semua')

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
          setDaftar(data || [])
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
        supabase
          .from('members')
          .update(data)
          .eq('email', editEmail),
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

    if (ok) {
      setBaru(kosong)
    }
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
    setBaru({
      ...baru,
      [kolom]: e.target.value,
    })
  }

  const ubahPeran = async (anggota, role) => {
    if (
      !window.confirm(
        `Ubah peran ${anggota.nama} menjadi ${role}?`,
      )
    ) {
      return
    }

    await jalankan(
      supabase
        .from('members')
        .update({ role })
        .eq('email', anggota.email),
      'Peran anggota berhasil diperbarui.',
    )
  }

  const hapus = async (anggota) => {
    if (!window.confirm(`Hapus ${anggota.nama}?`)) {
      return
    }

    const ok = await jalankan(
      supabase
        .from('members')
        .delete()
        .eq('email', anggota.email),
      'Anggota berhasil dihapus.',
    )

    if (ok && anggota.email === editEmail) {
      batalEdit()
    }
  }

  const kata = cari.toLowerCase().trim()

  const hasilPencarian = daftar.filter((anggota) => {
    const cocokKata =
      !kata ||
      [anggota.nama, anggota.email, anggota.role]
        .filter(Boolean)
        .some((nilai) =>
          String(nilai).toLowerCase().includes(kata),
        )

    const cocokPeran =
      filterPeran === 'semua' ||
      anggota.role === filterPeran

    return cocokKata && cocokPeran
  })

  return (
    <section>
      <h2>{editEmail ? 'Edit Anggota' : 'Anggota'}</h2>

      {pesan && (
        <p className={`notifikasi ${jenisPesan}`}>
          {jenisPesan === 'gagal' ? `Gagal: ${pesan}` : pesan}
        </p>
      )}

      <div className="filter-bar">
        <input
          type="search"
          placeholder="Cari nama atau email..."
          aria-label="Cari anggota"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
        />

        <select
          aria-label="Filter peran anggota"
          value={filterPeran}
          onChange={(e) => setFilterPeran(e.target.value)}
        >
          <option value="semua">Semua Peran</option>

          {peran.map((nilai) => (
            <option key={nilai} value={nilai}>
              {nilai}
            </option>
          ))}
        </select>
      </div>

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
          {peran.map((nilai) => (
            <option key={nilai} value={nilai}>
              {nilai}
            </option>
          ))}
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

      {hasilPencarian.map((anggota) => {
        const saya = anggota.email === emailSaya

        return (
          <div className="baris" key={anggota.email}>
            <div>
              <strong>
                {anggota.nama}
                {saya && ' (Anda)'}
              </strong>
              <br />
              <small>{anggota.email}</small>
            </div>

            <select
              value={anggota.role}
              disabled={saya}
              onChange={(e) =>
                ubahPeran(anggota, e.target.value)
              }
              aria-label={`Peran ${anggota.nama}`}
            >
              {peran.map((nilai) => (
                <option key={nilai} value={nilai}>
                  {nilai}
                </option>
              ))}
            </select>

            {!saya && (
              <>
                <button
                  type="button"
                  onClick={() => mulaiEdit(anggota)}
                >
                  Edit
                </button>

                <button
                  type="button"
                  onClick={() => hapus(anggota)}
                >
                  Hapus
                </button>
              </>
            )}
          </div>
        )
      })}

      {hasilPencarian.length === 0 && (
        <p className="data-kosong">
          {cari || filterPeran !== 'semua'
            ? 'Anggota tidak ditemukan.'
            : 'Belum ada data anggota.'}
        </p>
      )}
    </section>
  )
}
