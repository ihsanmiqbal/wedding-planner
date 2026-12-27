import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const kosong = { nama: '', jenis: '', kontak: '', harga: '', status: 'survei' }
const status = { survei: 'Survei', deal: 'Deal', lunas: 'Lunas', batal: 'Batal' }
const rupiah = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID')

export default function Vendor() {
  const [daftar, setDaftar] = useState([])
  const [baru, setBaru] = useState(kosong)
  const [pesan, setPesan] = useState('')
  const [versi, setVersi] = useState(0)
  const [editId, setEditId] = useState(null)

  useEffect(() => {
    supabase.from('vendors').select('*').order('jenis').order('nama')
      .then(({ data, error }) => {
        if (error) setPesan(error.message)
        else setDaftar(data)
      })
  }, [versi])

  const jalankan = async (query) => {
    const { error } = await query
    setPesan(error ? error.message : '')
    setVersi((v) => v + 1)
    return !error
  }

  const simpan = async (e) => {
    e.preventDefault()

    const data = {
      nama: baru.nama.trim(),
      jenis: baru.jenis.trim() || null,
      kontak: baru.kontak.trim() || null,
      harga: Number(baru.harga || 0),
      status: baru.status,
    }

    if (editId) {
      const ok = await jalankan(
        supabase.from('vendors').update(data).eq('id', editId),
      )

      if (ok) {
        setBaru(kosong)
        setEditId(null)
      }
      return
    }

    const ok = await jalankan(
      supabase.from('vendors').insert(data),
    )

    if (ok) setBaru(kosong)
  }

  const mulaiEdit = (vendor) => {
    setEditId(vendor.id)
    setBaru({
      nama: vendor.nama || '',
      jenis: vendor.jenis || '',
      kontak: vendor.kontak || '',
      harga: vendor.harga ?? '',
      status: vendor.status || 'survei',
    })
    setPesan('')
  }

  const batalEdit = () => {
    setEditId(null)
    setBaru(kosong)
    setPesan('')
  }

  const isi = (kolom) => (e) => {
    setBaru({ ...baru, [kolom]: e.target.value })
  }

  const ubahStatus = async (vendor, nilai) => {
    if (editId === vendor.id) {
      setBaru({ ...baru, status: nilai })
      return
    }

    await jalankan(
      supabase.from('vendors')
        .update({ status: nilai })
        .eq('id', vendor.id),
    )
  }

  return (
    <section>
      <h2>Vendor</h2>

      {pesan && <p>Gagal: {pesan}</p>}

      <form className="isian" onSubmit={simpan}>
        <input
          placeholder="Nama vendor"
          value={baru.nama}
          onChange={isi('nama')}
          required
        />

        <input
          placeholder="Jenis (mis. Katering, Foto)"
          value={baru.jenis}
          onChange={isi('jenis')}
        />

        <input
          placeholder="Kontak / No. WhatsApp"
          value={baru.kontak}
          onChange={isi('kontak')}
        />

        <input
          type="number"
          min="0"
          placeholder="Harga (Rp)"
          value={baru.harga}
          onChange={isi('harga')}
        />

        {editId && (
          <select
            aria-label="Status vendor"
            value={baru.status}
            onChange={isi('status')}
          >
            {Object.entries(status).map(([nilai, label]) => (
              <option key={nilai} value={nilai}>
                {label}
              </option>
            ))}
          </select>
        )}

        <button type="submit">
          {editId ? 'Simpan Perubahan' : 'Tambah'}
        </button>

        {editId && (
          <button type="button" onClick={batalEdit}>
            Batal
          </button>
        )}
      </form>

      {daftar.map((v) => (
        <div className="baris" key={v.id}>
          <div>
            <strong>{v.nama}</strong>
            <br />
            <small>
              {v.jenis || '-'} · {rupiah(v.harga)}
            </small>
            <br />
            <small>{v.kontak || '-'}</small>
          </div>

          <select
            value={v.status || 'survei'}
            onChange={(e) => ubahStatus(v, e.target.value)}
          >
            {Object.entries(status).map(([nilai, label]) => (
              <option key={nilai} value={nilai}>
                {label}
              </option>
            ))}
          </select>

          <button type="button" onClick={() => mulaiEdit(v)}>
            Edit
          </button>

          <button
            type="button"
            onClick={() =>
              window.confirm(`Hapus "${v.nama}"?`) &&
              jalankan(
                supabase.from('vendors').delete().eq('id', v.id),
              )
            }
          >
            Hapus
          </button>
        </div>
      ))}
    </section>
  )
}
