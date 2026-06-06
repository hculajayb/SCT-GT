import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import ProtectedRoute from './components/ProtectedRoute'
import Sidebar from './components/Sidebar'
import LoginPage from './pages/LoginPage'
import Dashboard from './pages/Dashboard'
import LineasPage from './pages/LineasPage'
import LineaDetallePage from './pages/LineaDetallePage'
import EstacionesPage from './pages/EstacionesPage'
import EstacionDetallePage from './pages/EstacionDetallePage'
import BusesPage from './pages/BusesPage'
import PilotosPage from './pages/PilotosPage'
import AlertasPage from './pages/AlertasPage'
import ReportesPage from './pages/ReportesPage'
import MapaPage from './pages/MapaPage'
import UsuariosPage from './pages/UsuariosPage'
import HorariosPage from './pages/HorariosPage'
import RecorridosPage from './pages/RecorridosPage'
import RecorridosLivePage from './pages/RecorridosLivePage'

function AppLayout() {
  const { user } = useAuth()

  // Si no hay sesión, solo mostrar la página de login
  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--bg-base)' }}>
      <Sidebar />
      <main className="flex-1 overflow-y-auto p-6" style={{ background: 'transparent' }}>
        <Routes>
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/lineas" element={<ProtectedRoute><LineasPage /></ProtectedRoute>} />
          <Route path="/lineas/:id" element={<ProtectedRoute><LineaDetallePage /></ProtectedRoute>} />
          <Route path="/estaciones" element={<ProtectedRoute><EstacionesPage /></ProtectedRoute>} />
          <Route path="/estaciones/:id" element={<ProtectedRoute><EstacionDetallePage /></ProtectedRoute>} />
          <Route path="/buses" element={<ProtectedRoute><BusesPage /></ProtectedRoute>} />
          <Route path="/pilotos" element={<ProtectedRoute><PilotosPage /></ProtectedRoute>} />
          <Route path="/alertas" element={<ProtectedRoute><AlertasPage /></ProtectedRoute>} />
          <Route path="/reportes" element={<ProtectedRoute><ReportesPage /></ProtectedRoute>} />
          <Route path="/mapa" element={<ProtectedRoute><MapaPage /></ProtectedRoute>} />
          <Route path="/horarios" element={<ProtectedRoute><HorariosPage /></ProtectedRoute>} />
          <Route path="/recorridos" element={<ProtectedRoute><RecorridosPage /></ProtectedRoute>} />
          <Route path="/live" element={<ProtectedRoute><RecorridosLivePage /></ProtectedRoute>} />
          <Route path="/usuarios" element={<ProtectedRoute minRole="ADMIN"><UsuariosPage /></ProtectedRoute>} />
          <Route path="/login" element={<Navigate to="/" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppLayout />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}
