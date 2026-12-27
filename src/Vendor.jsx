import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const formKosong = {
  nama: '',
  jenis: '',
  kontak: '',
  harga: '',
  status: 'survei',
}

const daftarStatus = {
  survei: 'Survei',
  deal: 'Deal',
  lunas: 'Lunas',
  batal: 'Batal',
}

const formatNominal = (nilai) => {
  const angka = String(nilai ?? '').replace(/\D/g, '')

  if (!angka) {
    return ''
  }

  return Number(angka).toLocaleString('id-ID')
}

const nominalMenjadiAngka = (nilai) => {
  const angka = String(nilai ?? '').replace(/\D/g, '')
  return Number(angka || 0)
}

const formatRupiah = (nilai) => {
  return `Rp${Number(nilai || 0).toLocaleString('id-ID')}`
}

export default function Vendor() {
  const [daftar, setDaftar] = useState([])
  const [form, setForm] = useState(formKosong)
  const [pesan, setPesan] = useState('')
  const [jenisPesan, setJenisPesan] = useState('')
  const [versi, setVersi] = useState(0)
  const [editId, setEditId] = useState(null)
  const [cari, setCari] = useState('')
  const [filterStatus, setFilterStatus] = useState('semua')

  useEffect(() => {
    const ambilVendor = async () => {
      const { data, error } = await supabase
        .from('vendors')
        .select('*')
        .order('jenis')
        .order('nama')

      if (error) {
        setPesan(error.message)
        setJenisPesan('gagal')
        return
      }

      setDaftar(data || [])
    }

    ambilVendor()
  }, [versi])

  const tampilkanPesan = (teks, jenis) => {
    setPesan(teks)
    setJenisPesan(jenis)
  }

  const jalankan = async (query, pesanBerhasil) => {
    const { error } = await query

    if (error) {
      tampilkanPesan(error.message, 'gagal')
      return false
    }

    tampilkanPesan(pesanBerhasil, 'berhasil')
    setVersi((nilai) => nilai + 1)
    return true
  }

  const ubahForm = (kolom, nilai) => {
    setForm((dataLama) => ({
      ...dataLama,
      [kolom]: nilai,
    }))
  }

  const ubahHarga = (e) => {
    ubahForm('harga', formatNominal(e.target.value))
  }

  const simpan = async (e) => {
    e.preventDefault()

    const dataVendor = {
      nama: form.nama.trim(),
      jenis: form.jenis.trim() || null,
      kontak: form.kontak.trim() || null,
      harga: nominalMenjadiAngka(form.harga),
      status: form.status,
    }

    if (!dataVendor.nama) {
      tampilkanPesan('Nama vendor wajib diisi.', 'gagal')
      return
    }

    if (editId) {
      const berhasil = await jalankan(
        supabase
          .from('vendors')
          .update(dataVendor)
          .eq('id', editId),
        'Data vendor berhasil diperbarui.',
      )

      if (berhasil) {
        setForm(formKosong)
        setEditId(null)
      }

      return
    }

    const berhasil = await jalankan(
      supabase
        .from('vendors')
        .insert(dataVendor),
      'Vendor berhasil ditambahkan.',
    )

    if (berhasil) {
      setForm(formKosong)
    }
  }

  const mulaiEdit = (vendor) => {
    setEditId(vendor.id)

    setForm({
      nama: vendor.nama || '',
      jenis: vendor.jenis || '',
      kontak: vendor.kontak || '',
      harga: formatNominal(vendor.harga),
      status: vendor.status || 'survei',
    })

    setPesan('')
    setJenisPesan('')

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  const batalEdit = () => {
    setEditId(null)
    setForm(formKosong)
    setPesan('')
    setJenisPesan('')
  }

  const ubahStatus = async (vendor, statusBaru) => {
    if (editId === vendor.id) {
      ubahForm('status', statusBaru)
      return
    }

    await jalankan(
      supabase
        .from('vendors')
        .update({ status: statusBaru })
        .eq('id', vendor.id),
      'Status vendor berhasil diperbarui.',
    )
  }

  const hapus = async (vendor) => {
    const yakin = window.confirm(`Hapus vendor "${vendor.nama}"?`)

    if (!yakin) {
      return
    }

    const berhasil = await jalankan(
      supabase
        .from('vendors')
        .delete()
        .eq('id', vendor.id),
      'Vendor berhasil dihapus.',
    )

    if (berhasil && vendor.id === editId) {
      batalEdit()
    }
  }

  const kataKunci = cari.toLowerCase().trim()

  const hasilPencarian = daftar.filter((vendor) => {
    const cocokPencarian =
      !kataKunci ||
      [
        vendor.nama,
        vendor.jenis,
        vendor.kontak,
        vendor.status,
      ]
        .filter(Boolean)
        .some((nilai) =>
          String(nilai)
            .toLowerCase()
            .includes(kataKunci),
        )

    const cocokStatus =
      filterStatus === 'semua' ||
      vendor.status === filterStatus

    return cocokPencarian && cocokStatus
  })

  return (
    <section>
      <h2>{editId ? 'Edit Vendor' : 'Vendor'}</h2>

      {pesan && (
        <p className={`notifikasi ${jenisPesan}`}>
          {jenisPesan === 'gagal' ? `Gagal: ${pesan}` : pesan}
        </p>
      )}

      <div className="filter-bar">
        <input
          type="search"
          placeholder="Cari vendor, jenis, kontak, atau status..."
          aria-label="Cari vendor"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
        />

        <select
          aria-label="Filter status vendor"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="semua">Semua Status</option>

          {Object.entries(daftarStatus).map(([nilai, label]) => (
            <option key={nilai} value={nilai}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <form className="isian" onSubmit={simpan}>
        <input
          type="text"
          placeholder="Nama vendor"
          value={form.nama}
          onChange={(e) => ubahForm('nama', e.target.value)}
          required
        />

        <input
          type="text"
          placeholder="Jenis vendor"
          value={form.jenis}
          onChange={(e) => ubahForm('jenis', e.target.value)}
        />

        <input
          type="text"
          placeholder="Kontak"
          value={form.kontak}
          onChange={(e) => ubahForm('kontak', e.target.value)}
        />

        <input
          type="text"
          inputMode="numeric"
          placeholder="Harga, contoh: 1.500.000"
          value={form.harga}
          onChange={ubahHarga}
        />

        <select
          aria-label="Status vendor"
          value={form.status}
          onChange={(e) => ubahForm('status', e.target.value)}
        >
          {Object.entries(daftarStatus).map(([nilai, label]) => (
            <option key={nilai} value={nilai}>
              {label}
            </option>
          ))}
        </select>

        <button type="submit">
          {editId ? 'Simpan Perubahan' : 'Tambah Vendor'}
        </button>

        {editId && (
          <button type="button" onClick={batalEdit}>
            Batal
          </button>
        )}
      </form>

      {hasilPencarian.map((vendor) => (
        <div className="baris" key={vendor.id}>
          <div>
            <strong>{vendor.nama}</strong>
            <br />

            <small>
              {vendor.jenis || 'Jenis belum diisi'}
              {vendor.kontak ? ` · ${vendor.kontak}` : ''}
            </small>

            <br />

            <small>{formatRupiah(vendor.harga)}</small>
          </div>

          <select
            aria-label={`Status ${vendor.nama}`}
            value={vendor.status || 'survei'}
            onChange={(e) => ubahStatus(vendor, e.target.value)}
          >
            {Object.entries(daftarStatus).map(([nilai, label]) => (
              <option key={nilai} value={nilai}>
                {label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => mulaiEdit(vendor)}
          >
            Edit
          </button>

          <button
            type="button"
            onClick={() => hapus(vendor)}
          >
            Hapus
          </button>
        </div>
      ))}

      {hasilPencarian.length === 0 && (
        <p className="data-kosong">
          {cari || filterStatus !== 'semua'
            ? 'Vendor tidak ditemukan.'
            : 'Belum ada data vendor.'}
        </p>
      )}
    </section>
  )
}
