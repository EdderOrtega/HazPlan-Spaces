import { Route, Routes } from 'react-router-dom'
import Header from './components/Header.jsx'
import PieDePagina from './components/Footer.jsx'
import AddSpace from './pages/AddSpace.jsx'
import Admin from './pages/Admin.jsx'
import EditSpace from './pages/EditSpace.jsx'
import Home from './pages/Home.jsx'
import ListSpaces from './pages/ListSpaces.jsx'
import SpaceDetails from './pages/SpaceDetails.jsx'

function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/espacios/:id" element={<SpaceDetails />} />
        <Route path="/administración" element={<Admin />} />
        <Route path="/administracion" element={<Admin />} />
        <Route path="/administracion/agregar" element={<Admin><AddSpace /></Admin>} />
        <Route path="/administracion/espacios" element={<Admin><ListSpaces /></Admin>} />
        <Route path="/administracion/espacios/:id/editar" element={<Admin><EditSpace /></Admin>} />
      </Routes>
      <PieDePagina />
    </>
  )
}

export default App
