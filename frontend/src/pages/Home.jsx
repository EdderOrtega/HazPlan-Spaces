import { useState } from 'react'
import Categories from '../components/Categories.jsx'
import Recommendations from '../components/Recommendations.jsx'
import SearchBar from '../components/SearchBar.jsx'
import './Home.css'

function Home() {
  const [seleccionadas, setSeleccionadas] = useState([])
  const [pagina, setPagina] = useState(1)

  function seleccionarCategoria(id) {
    setSeleccionadas(anteriores => anteriores.includes(id)
      ? anteriores.filter(categoria => categoria !== id)
      : [...anteriores, id])
    setPagina(1)
  }

  function limpiarFiltros() {
    setSeleccionadas([])
    setPagina(1)
  }

  return (
    <main className="home">
      <SearchBar />

      <div className="home-content">
        <Categories seleccionadas={seleccionadas} onSeleccionar={seleccionarCategoria} onLimpiar={limpiarFiltros} />
        <Recommendations seleccionadas={seleccionadas} paginaActual={pagina} onCambiarPagina={setPagina} />
      </div>
    </main>
  )
}

export default Home
