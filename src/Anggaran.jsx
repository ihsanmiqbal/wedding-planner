import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import Formulir from './Formulir'
import Kontrak from './Kontrak'
import { simpanExcel } from './tamuData'
import { rupiah, jumlah, dibayar, kategoriAnggaran, jenisTagihan } from './uang'

const sama = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase()

export default function Anggaran() {
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('ringkasan')
  const [edit, setEdit] = useState(null)
  const [pesan, setPesan] = useState('')
  const [versi, setVersi] = useState(0)

  useEffect(() => {
    const ambil = (tabel, urut = 'id') => supabase.from(tabel).select('*').order(urut)
    Promise.all([ambil('budget_items'), ambil('kontrak'), ambil('tagihan', 'jatuh_tempo'),
      ambil('pembayaran', 'tanggal'), ambil('vendors', 'nama'), ambil('wedding_anggaran'),
    ]).then((hasil) => {
      const error = hasil.find((h) => h.error)?.error
      if (error) return setPesan(error.message)
      const [alokasi, kontrak, tagihan, pembayaran, vendors, total] = hasil.map((h) => h.data)
      setData({ alokasi, kontrak, tagihan, pembayaran, vendors, total: total[0]?.total || 0 })
    })
  }, [versi])

  const jalankan = async (query) => {
    const { error } = await query
    // 23503: data masih dipakai, mis. kontrak yang sudah punya pembayaran.
    setPesan(!error ? '' : error.code === '23503'
      ? 'Kontrak yang sudah punya pembayaran tidak bisa dihapus.' : error.message)
    setVersi((v) => v + 1)
    return !error
  }

  if (!data) return <p>{pesan ? `Gagal: ${pesan}` : 'Memuat keuangan...'}</p>

  const { alokasi, kontrak, tagihan, pembayaran, total } = data
  const terbayar = jumlah(pembayaran)
  const nilaiKontrak = jumlah(kontrak, 'nilai')
  const namaKontrak = (id) => kontrak.find((k) => k.id === id)?.nama || '-'
  const kategori = [...alokasi.map((a) => a.kategori), ...kontrak.map((k) => k.kategori)]
    .filter((k, i, semua) => semua.findIndex((x) => sama(x, k)) === i)
  const belumLunas = tagihan
    .map((t) => ({ ...t, kurang: t.nominal - dibayar(pembayaran, 'tagihan_id', t.id) }))
    .filter((t) => t.kurang > 0)

  const simpanAlokasi = async (isi) => {
    const ok = await jalankan(edit
      ? supabase.from('budget_items').update(isi).eq('id', edit.id)
      : supabase.from('budget_items').insert(isi))
    if (ok) setEdit(null)
    return ok
  }

  const ekspor = () => simpanExcel('laporan-pembayaran.xlsx',
    ['Tanggal', 'Kontrak', 'Kategori', 'Jumlah', 'Sumber Dana', 'Catatan'],
    pembayaran.map((p) => [p.tanggal, namaKontrak(p.kontrak_id),
      kontrak.find((k) => k.id === p.kontrak_id)?.kategori, p.nominal,
      p.sumber_dana, p.catatan]))

  return (
    <section>
      <h2>Anggaran</h2>
      <div className="tombol-form" style={{ marginBottom: 12 }}>
        <button disabled={tab === 'ringkasan'} onClick={() => setTab('ringkasan')}>Ringkasan</button>
        <button disabled={tab === 'kontrak'} onClick={() => setTab('kontrak')}>Kontrak & bayar</button>
      </div>
      {pesan && <p role="status">Gagal: {pesan}</p>}

      {tab === 'kontrak' ? <Kontrak data={data} jalankan={jalankan} /> : (
        <>
          <div className="kartu" style={{ textAlign: 'left' }}>
            <p>Total anggaran <strong>{rupiah(total)}</strong></p>
            <p>Dialokasikan {rupiah(jumlah(alokasi, 'rencana'))}</p>
            <p>Nilai kontrak {rupiah(nilaiKontrak)}</p>
            <p>Sudah dibayar <strong>{rupiah(terbayar)}</strong></p>
            <p>Sisa anggaran <strong>{rupiah(total - terbayar)}</strong></p>
            <p>Kontrak belum dibayar {rupiah(nilaiKontrak - terbayar)}</p>
            {!total && <small>Isi total anggaran di Profil Pernikahan.</small>}
          </div>

          <h3>Jatuh tempo</h3>
          {!belumLunas.length && <p>Tidak ada tagihan yang belum lunas.</p>}
          {belumLunas.map((t) => (
            <p key={t.id}>{t.jatuh_tempo || 'Tanpa tempo'} · {namaKontrak(t.kontrak_id)} ·{' '}
              {jenisTagihan[t.jenis]} {rupiah(t.kurang)}</p>
          ))}

          <h3>Per kategori</h3>
          {kategori.map((nama) => {
            const rencana = jumlah(alokasi.filter((a) => sama(a.kategori, nama)), 'rencana')
            const id = kontrak.filter((k) => sama(k.kategori, nama)).map((k) => k.id)
            const pakai = jumlah(pembayaran.filter((p) => id.includes(p.kontrak_id)))
            const persen = rencana ? Math.min(100, pakai / rencana * 100) : pakai ? 100 : 0
            return (
              <div key={nama} style={{ textAlign: 'left' }}>
                <small>{nama}: {rupiah(pakai)} dari {rupiah(rencana)}
                  {pakai > rencana && ' (melebihi alokasi)'}</small>
                <div className="progres"><div style={{ width: `${persen}%`,
                  background: pakai > rencana ? '#a8432f' : undefined }} /></div>
              </div>
            )
          })}

          <h3>{edit ? 'Edit alokasi' : 'Tambah alokasi'}</h3>
          <Formulir key={edit?.id || 'baru'} awal={edit} onSimpan={simpanAlokasi}
            onBatal={edit ? () => setEdit(null) : undefined}
            isian={[
              { nama: 'kategori', label: 'Kategori', wajib: true, saran: kategoriAnggaran },
              { nama: 'rencana', label: 'Alokasi (Rp)', jenis: 'uang', wajib: true },
            ]} />
          {alokasi.map((a) => (
            <div className="baris" key={a.id}>
              <div><strong>{a.kategori}</strong><br /><small>{rupiah(a.rencana)}</small></div>
              <button onClick={() => setEdit(a)}>Edit</button>
              <button onClick={() => window.confirm(`Hapus alokasi ${a.kategori}?`) &&
                jalankan(supabase.from('budget_items').delete().eq('id', a.id))}>Hapus</button>
            </div>
          ))}
          <button onClick={ekspor} disabled={!pembayaran.length}>Export laporan ke Excel</button>
        </>
      )}
    </section>
  )
}
