import { useState } from 'react'
import { supabase } from './supabase'
import Formulir from './Formulir'
import { rupiah, dibayar, kategoriAnggaran, jenisTagihan } from './uang'

const hariIni = new Date().toLocaleDateString('en-CA')

export default function Kontrak({ data, jalankan }) {
  const { kontrak, tagihan, pembayaran, vendors } = data
  const [buka, setBuka] = useState(null) // form yang sedang tampil
  const tutup = () => setBuka(null)

  const simpan = (tabel, id, tambahan = {}) => async (isi) => {
    const baris = { ...isi, ...tambahan }
    const ok = await jalankan(id
      ? supabase.from(tabel).update(baris).eq('id', id)
      : supabase.from(tabel).insert(baris))
    if (ok) tutup()
    return ok
  }
  const hapus = (tabel, id, tanya) => {
    if (window.confirm(tanya)) jalankan(supabase.from(tabel).delete().eq('id', id))
  }

  const isianKontrak = [
    { nama: 'nama', label: 'Nama kontrak (mis. Paket katering)', wajib: true },
    { nama: 'kategori', label: 'Kategori', wajib: true, saran: kategoriAnggaran },
    { nama: 'vendor_id', label: 'Vendor', jenis: 'pilihan', angka: true,
      kosong: 'Tanpa vendor', pilihan: vendors.map((v) => [v.id, v.nama]) },
    { nama: 'nilai', label: 'Nilai kontrak (Rp)', jenis: 'uang', wajib: true },
  ]
  const isianTagihan = [
    { nama: 'jenis', label: 'Jenis tagihan', jenis: 'pilihan', wajib: true,
      awal: 'dp', pilihan: Object.entries(jenisTagihan) },
    { nama: 'nominal', label: 'Nominal (Rp)', jenis: 'uang', wajib: true },
    { nama: 'jatuh_tempo', label: 'Jatuh tempo', jenis: 'tanggal' },
  ]
  const isianBayar = [
    { nama: 'nominal', label: 'Jumlah dibayar (Rp)', jenis: 'uang', wajib: true },
    { nama: 'tanggal', label: 'Tanggal bayar', jenis: 'tanggal', wajib: true, awal: hariIni },
    { nama: 'sumber_dana', label: 'Sumber dana', saran: ['Tabungan sendiri',
      'Tabungan pasangan', 'Keluarga pria', 'Keluarga wanita'] },
    { nama: 'catatan', label: 'Catatan' },
  ]
  const form = (kunci) => buka?.kunci === kunci

  return (
    <>
      {form('kontrak-baru')
        ? <Formulir isian={isianKontrak} onSimpan={simpan('kontrak')} onBatal={tutup} />
        : <button onClick={() => setBuka({ kunci: 'kontrak-baru' })}>+ Tambah kontrak</button>}
      {!kontrak.length && <p>Belum ada kontrak.</p>}

      {kontrak.map((k) => {
        const lunas = dibayar(pembayaran, 'kontrak_id', k.id)
        const tg = tagihan.filter((t) => t.kontrak_id === k.id)
        const pb = pembayaran.filter((p) => p.kontrak_id === k.id)
        const vendor = vendors.find((v) => v.id === k.vendor_id)
        if (form(`kontrak-${k.id}`)) {
          return <Formulir key={k.id} isian={isianKontrak} awal={k}
            onSimpan={simpan('kontrak', k.id)} onBatal={tutup} />
        }
        return (
          <div className="kartu" key={k.id} style={{ textAlign: 'left', margin: '12px 0' }}>
            <strong>{k.nama}</strong><br />
            <small>{[k.kategori, vendor?.nama].filter(Boolean).join(' · ')}</small><br />
            <small>Kontrak {rupiah(k.nilai)} · Dibayar {rupiah(lunas)} · Sisa {rupiah(k.nilai - lunas)}</small>

            {tg.map((t) => {
              const sudah = dibayar(pembayaran, 'tagihan_id', t.id)
              if (form(`tagihan-${t.id}`)) {
                return <Formulir key={t.id} isian={isianTagihan} awal={t}
                  onSimpan={simpan('tagihan', t.id)} onBatal={tutup} />
              }
              return (
                <div className="tombol-form" key={t.id}>
                  <p style={{ width: '100%', margin: '8px 0 0' }}>
                    {jenisTagihan[t.jenis]} {rupiah(t.nominal)} · {t.jatuh_tempo || 'tanpa tempo'}
                    {' · '}{sudah >= t.nominal ? 'Lunas' : `Kurang ${rupiah(t.nominal - sudah)}`}
                  </p>
                  {sudah < t.nominal && (
                    <button onClick={() => setBuka({ kunci: `bayar-${k.id}`,
                      tagihan: t.id, awal: { nominal: t.nominal - sudah } })}>Bayar</button>
                  )}
                  <button onClick={() => setBuka({ kunci: `tagihan-${t.id}` })}>Edit</button>
                  <button onClick={() => hapus('tagihan', t.id,
                    'Hapus tagihan ini? Pembayarannya tetap tersimpan.')}>Hapus</button>
                </div>
              )
            })}

            {pb.length > 0 && <p><small>Riwayat pembayaran</small></p>}
            {pb.map((p) => (
              <div key={p.id}>
                <small>{p.tanggal} · {rupiah(p.nominal)}
                  {p.sumber_dana && ` · ${p.sumber_dana}`}{p.catatan && ` · ${p.catatan}`} </small>
                <button onClick={() => hapus('pembayaran', p.id,
                  'Hapus catatan pembayaran ini?')}>Hapus</button>
              </div>
            ))}

            {form(`tagihan-baru-${k.id}`) && <Formulir isian={isianTagihan} onBatal={tutup}
              onSimpan={simpan('tagihan', null, { kontrak_id: k.id })} />}
            {form(`bayar-${k.id}`) && <Formulir key={buka.tagihan} isian={isianBayar}
              awal={buka.awal} tombol="Simpan pembayaran" onBatal={tutup}
              onSimpan={simpan('pembayaran', null,
                { kontrak_id: k.id, tagihan_id: buka.tagihan ?? null })} />}

            <div className="tombol-form" style={{ marginTop: 12 }}>
              <button onClick={() => setBuka({ kunci: `tagihan-baru-${k.id}` })}>+ Tagihan</button>
              <button onClick={() => setBuka({ kunci: `bayar-${k.id}` })}>+ Pembayaran</button>
              <button onClick={() => setBuka({ kunci: `kontrak-${k.id}` })}>Edit</button>
              <button onClick={() => hapus('kontrak', k.id, `Hapus kontrak "${k.nama}"?`)}>Hapus</button>
            </div>
          </div>
        )
      })}
    </>
  )
}
