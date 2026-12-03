import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout'
import { TidakDitemukan } from './components/HalamanGalat'
import { BannerLuring } from './components/ui'
import Dashboard from './pages/Dashboard'
import Users from './pages/Users'
import LogAktivitas from './pages/LogAktivitas'
import LogError from './pages/LogError'
import VersiInstrumen from './pages/versi-instrumen/VersiInstrumen'
import TambahVersiInstrumen from './pages/versi-instrumen/TambahVersiInstrumen'
import VersiInstrumenDetail from './pages/versi-instrumen/VersiInstrumenDetail'
import Login from './pages/Login'
import LupaPassword from './pages/LupaPassword'
import ResetPassword from './pages/ResetPassword'
import GantiPassword from './pages/GantiPassword'
import VerifikasiEmail from './pages/VerifikasiEmail'
import PilihPeriode from './pages/PilihPeriode'
import Notifikasi from './pages/Notifikasi'
import PedomanIndikator from './pages/PedomanIndikator'
import ExportLke from './pages/ExportLke'
import RencanaKegiatan from './pages/rencana-kegiatan/RencanaKegiatan'
import RencanaKegiatanDetail from './pages/rencana-kegiatan/RencanaKegiatanDetail'
import PetaRelasiKegiatan from './pages/rencana-kegiatan/PetaRelasiKegiatan'
import PengaturanPeriode from './pages/periode/PengaturanPeriode'
import KonfigurasiPeriode from './pages/periode/KonfigurasiPeriode'
import RepositoriBukti from './pages/bukti/RepositoriBukti'
import RepositoriDetail from './pages/bukti/RepositoriDetail'
import ArsipBukti from './pages/bukti/ArsipBukti'
import VerifikasiBukti from './pages/bukti/VerifikasiBukti'
import VerifikasiDetail from './pages/bukti/VerifikasiDetail'
import PelaporanMetadata from './pages/pelaporan-metadata/PelaporanMetadata'

function App() {
  return (
    <>
      <BannerLuring />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/lupa-password" element={<LupaPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/ganti-password" element={<GantiPassword />} />
        <Route path="/verifikasi-email" element={<VerifikasiEmail />} />
        <Route element={<AppLayout bare />}>
          <Route path="/pilih-periode" element={<PilihPeriode />} />
          {/* Layanan terpisah dari EPSS: dibuka dari Pilih Periode, tanpa sidebar EPSS */}
          <Route path="/pelaporan-metadata" element={<PelaporanMetadata />} />
        </Route>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/notifikasi" element={<Notifikasi />} />
          <Route path="/pedoman-indikator" element={<PedomanIndikator />} />
          <Route path="/rencana-kegiatan" element={<RencanaKegiatan />} />
          <Route path="/rencana-kegiatan/peta-relasi" element={<PetaRelasiKegiatan />} />
          <Route path="/rencana-kegiatan/:kegiatanId" element={<RencanaKegiatanDetail />} />
          <Route path="/repositori-bukti-dukung" element={<RepositoriBukti />} />
          <Route path="/repositori-bukti-dukung/arsip" element={<ArsipBukti />} />
          <Route path="/repositori-bukti-dukung/:kegiatanId" element={<RepositoriDetail />} />
          <Route path="/verifikasi-bukti-dukung" element={<VerifikasiBukti />} />
          <Route path="/verifikasi-bukti-dukung/:kegiatanId/:indikatorId" element={<VerifikasiDetail />} />
          <Route path="/export-lke" element={<ExportLke />} />
          <Route path="/pengaturan-periode" element={<PengaturanPeriode />} />
          <Route path="/pengaturan-periode/:id" element={<KonfigurasiPeriode />} />
          <Route path="/users" element={<Users />} />
          <Route path="/versi-instrumen" element={<VersiInstrumen />} />
          <Route path="/versi-instrumen/baru" element={<TambahVersiInstrumen />} />
          <Route path="/versi-instrumen/:id" element={<VersiInstrumenDetail />} />
          <Route path="/log-aktivitas" element={<LogAktivitas />} />
          <Route path="/log-error" element={<LogError />} />
        </Route>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<TidakDitemukan />} />
      </Routes>
    </>
  )
}

export default App
