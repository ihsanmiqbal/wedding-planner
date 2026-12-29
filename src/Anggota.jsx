import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const kosong = {
  email: '',
  nama: '',
  role: 'keluarga',
}

const peran = ['admin', 'keluarga', 'lihat']

const labelPeran = (role) => role ?? 'menunggu'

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

    if (!data.role) {
      setPesan('Pilih peran anggota terlebih dahulu.')
      setJenisPesan('gagal')
      return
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

    const sudahTerdaftar = daftar.some(
      (anggota) => anggota.email === data.email,
    )

    if (sudahTerdaftar) {
      setPesan(
        'Email itu sudah terdaftar. Pilih perannya langsung pada daftar di bawah.',
      )
      setJenisPesan('gagal')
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
      role: anggota.role || '',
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
    const namaTampil = anggota.nama || anggota.email

    if (!window.confirm(`Ubah peran ${namaTampil} menjadi ${role}?`)) {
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
    const namaTampil = anggota.nama || anggota.email

    if (!window.confirm(`Hapus ${namaTampil}?`)) {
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

  const jumlahMenunggu = daftar.filter(
    (anggota) => anggota.role == null,
  ).length

  const urut = [...daftar].sort((a, b) => {
    const aMenunggu = a.role == null
    const bMenunggu = b.role == null

    if (aMenunggu !== bMenunggu) {
      return aMenunggu ? -1 : 1
    }

    return (a.nama || a.email).localeCompare(b.nama || b.email)
  })

  const hasilPencarian = urut.filter((anggota) => {
    const cocokKata =
      !kata ||
      [anggota.nama, anggota.email, labelPeran(anggota.role)]
        .filter(Boolean)
        .some((nilai) =>
          String(nilai).toLowerCase().includes(kata),
        )

    const cocokPeran =
      filterPeran === 'semua' ||
      (filterPeran === 'menunggu'
        ? anggota.role == null
        : anggota.role === filterPeran)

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
          <option value="menunggu">
            Menunggu{jumlahMenunggu ? ` (${jumlahMenunggu})` : ''}
          </option>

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
        />

        <select
          aria-label="Peran"
          value={baru.role}
          onChange={isi('role')}
          required
        >
          {!baru.role && (
            <option value="" disabled>
              — pilih peran —
            </option>
          )}

          {peran.map((nilai) => (
            <option key={nilai} value={nilai}>
              {nilai}
            </option>
          ))}
        </select>

        <div className="tombol-form">
          <button type="submit">
            {editEmail ? 'Simpan Perubahan' : 'Tambah'}
          </button>

          {editEmail && (
            <button type="button" onClick={batalEdit}>
              Batal
            </button>
          )}
        </div>
      </form>

      {hasilPencarian.length === 0 ? (
        <p className="data-kosong">
          {daftar.length === 0
            ? 'Belum ada anggota.'
            : 'Tidak ada anggota yang cocok.'}
        </p>
      ) : (
        hasilPencarian.map((anggota) => {
          const saya = anggota.email === emailSaya
          const menunggu = anggota.role == null
          const namaTampil = anggota.nama || anggota.email

          return (
            <div
              className={`baris${menunggu ? ' menunggu' : ''}`}
              key={anggota.email}
            >
              <div>
                <strong>
                  {anggota.nama || (
                    <span style={{ opacity: 0.6 }}>(tanpa nama)</span>
                  )}
                  {saya && ' (Anda)'}
                </strong>
                {menunggu && (
                  <small className="lencana-menunggu">menunggu</small>
                )}
                <br />
                <small>{anggota.email}</small>
              </div>

              <select
                value={anggota.role ?? ''}
                disabled={saya}
                onChange={(e) => ubahPeran(anggota, e.target.value)}
                aria-label={`Peran ${namaTampil}`}
              >
                {menunggu && (
                  <option value="" disabled>
                    — menunggu dipilih —
                  </option>
                )}

                {peran.map((nilai) => (
                  <option key={nilai} value={nilai}>
                    {nilai}
                  </option>
                ))}
              </select>

              <button type="button" onClick={() => mulaiEdit(anggota)}>
                Edit
              </button>

              {!saya && (
                <button type="button" onClick={() => hapus(anggota)}>
                  Hapus
                </button>
              )}
            </div>
          )
        })
      )}
    </section>
  )
}
