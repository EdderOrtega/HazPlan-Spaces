import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import AdminRoute from './components/AdminRoute.jsx'
import WhatsAppButton from './components/WhatsAppButton.jsx'
import Header from './components/Header.jsx'
import PieDePagina from './components/Footer.jsx'
import AddCategory from './pages/AddCategory.jsx'
import AddSpace from './pages/AddSpace.jsx'
import Admin from './pages/Admin.jsx'
import AdminCategories from './pages/AdminCategories.jsx'
import AdminFeatures from './pages/AdminFeatures.jsx'
import AdminUsers from './pages/AdminUsers.jsx'
import AdminSpacePolicies from './pages/AdminSpacePolicies.jsx'
import EditSpace from './pages/EditSpace.jsx'
import Favorites from './pages/Favorites.jsx'
import Home from './pages/Home.jsx'
import ListSpaces from './pages/ListSpaces.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import MyReservations from './pages/MyReservations.jsx'
import ReservationSuccess from './pages/ReservationSuccess.jsx'
import ReservationCheckout from './pages/ReservationCheckout.jsx'
import { rutaReserva } from './components/disponibilidad.js'
import SpaceDetails from './pages/SpaceDetails.jsx'
import { useAuth } from './context/AuthContext.jsx'

function SoloVisitantes() {
  const { autenticado, cargando } = useAuth()
  const { pathname, state } = useLocation()
  const destinoReserva = rutaReserva(state?.reserva)
  const origen = state?.origen
  const regreso = pathname === '/login' && typeof origen === 'string'
    && (origen === '/favoritos' || origen === '/reservaciones' || /^\/reservaciones\/[1-9]\d*\/confirmacion$/.test(origen) || /^\/espacios\/[1-9]\d*$/.test(origen)) ? origen : '/'
  if (autenticado) return <Navigate to={destinoReserva ?? regreso} replace />
  if (cargando) {
    return <main className="pagina-registro"><p className="estado-login" role="status">Comprobando sesión…</p></main>
  }
  return <Outlet />
}

function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/espacios/:id" element={<SpaceDetails />} />
        <Route element={<><Outlet /><WhatsAppButton /></>}>
          <Route path="/" element={<Home />} />
          <Route element={<SoloVisitantes />}>
            <Route path="/login" element={<Login />} />
            <Route path="/registro" element={<Register />} />
          </Route>
          <Route path="/reservaciones" element={<MyReservations />} />
          <Route path="/reservaciones/:id/confirmacion" element={<ReservationSuccess />} />
          <Route path="/espacios/:id/reservar" element={<ReservationCheckout />} />
          <Route path="/favoritos" element={<Favorites />} />
        </Route>
        <Route element={<AdminRoute />}>
          <Route path="/administración" element={<Admin />} />
          <Route path="/administracion" element={<Admin />} />
          <Route path="/administracion/agregar" element={<Admin><AddSpace /></Admin>} />
          <Route path="/administracion/espacios" element={<Admin><ListSpaces /></Admin>} />
          <Route path="/administracion/espacios/:id/politicas" element={<Admin><AdminSpacePolicies /></Admin>} />
          <Route path="/administracion/espacios/:id/editar" element={<Admin><EditSpace /></Admin>} />
          <Route path="/administracion/usuarios" element={<Admin><AdminUsers /></Admin>} />
          <Route path="/administracion/categorias" element={<Admin><AdminCategories /></Admin>} />
          <Route path="/administracion/categorias/agregar" element={<Admin><AddCategory /></Admin>} />
          <Route path="/administracion/caracteristicas" element={<Admin><AdminFeatures /></Admin>} />
        </Route>
      </Routes>
      <PieDePagina />
    </>
  )
}

export default App
