import { Route, Routes } from 'react-router-dom'
import Header from './components/Header.jsx'
import PieDePagina from './components/Footer.jsx'
import Admin from './pages/Admin.jsx'
import Home from './pages/Home.jsx'

function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/administración" element={<Admin />} />
        <Route path="/administracion" element={<Admin />} />
        <Route path="/administracion/agregar" element={<Admin titulo="Agregar espacio" />} />
        <Route path="/administracion/espacios" element={<Admin titulo="Lista de espacios" />} />
      </Routes>
      <PieDePagina />
    </>
  )
}

export default App
