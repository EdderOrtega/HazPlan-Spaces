import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import Pagination from '../components/Pagination.jsx'
import SpaceCard from '../components/SpaceCard.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useFavorites } from '../context/FavoritesContext.jsx'
import { enviarPeticion, ORIGEN_API } from '../services/api.js'
import './Favorites.css'

const POR_PAGINA = 10

function Favorites() {
  const { usuario, cargando, error, verificarSesion } = useAuth()
  const { key } = useLocation()
  if (cargando) return <main className="pagina-favoritos" role="status">Comprobando sesión…</main>
  if (error && !usuario) {
    return (
      <main className="pagina-favoritos">
        <p role="alert">No pudimos comprobar tu sesión.</p>
        <button type="button" className="accion-favoritos" onClick={verificarSesion}>Reintentar</button>
      </main>
    )
  }
  if (!usuario) return <Navigate to="/login" state={{ origen: '/favoritos' }} replace />
  return <ListadoFavoritos key={usuario.id + '-' + key} />
}

function ListadoFavoritos() {
  const { cargandoFavoritos, hayPendientes, sincronizar, esFavorito } = useFavorites()
  const [estado, setEstado] = useState('cargando')
  const [espacios, setEspacios] = useState([])
  const [pagina, setPagina] = useState(1)

  useEffect(() => { window.scrollTo(0, 0) }, [])

  useEffect(() => {
    // Al entrar desde otra página, espera a que terminen las escrituras ya iniciadas.
    if (estado !== 'cargando' || cargandoFavoritos || hayPendientes) return
    const controlador = new AbortController()
    const { signal } = controlador

    async function cargar() {
      try {
        const respuesta = await enviarPeticion('/api/favorites', { signal, cache: 'no-store' })
        const datos = await respuesta.json()
        if (signal.aborted) return
        if (!Array.isArray(datos) || datos.some(espacio => !Number.isSafeInteger(espacio?.id) || espacio.id <= 0)) {
          throw new Error()
        }
        sincronizar(datos.map(espacio => espacio.id))
        setEspacios(datos)
        setEstado('listo')
      } catch {
        if (!signal.aborted) setEstado('error')
      }
    }

    cargar()
    return () => controlador.abort()
  }, [estado, cargandoFavoritos, hayPendientes, sincronizar])

  const guardados = espacios.filter(espacio => esFavorito(espacio.id))
  const total = guardados.length
  const paginas = Math.ceil(total / POR_PAGINA)
  const actual = Math.min(pagina, paginas || 1)
  const inicio = (actual - 1) * POR_PAGINA
  const visibles = guardados.slice(inicio, inicio + POR_PAGINA)

  return (
    <main className="pagina-favoritos">
      <header className="encabezado-favoritos">
        <div>
          <h1>Mis favoritos</h1>
          {estado === 'listo' && (
            <p role="status">{total} {total === 1 ? 'espacio guardado' : 'espacios guardados'}</p>
          )}
        </div>
        <Link className="accion-favoritos" to="/">Volver al catálogo</Link>
      </header>

      {estado === 'cargando' && <p className="estado-favoritos" role="status">Cargando tus favoritos…</p>}
      {estado === 'error' && (
        <div className="estado-favoritos">
          <p role="alert">No pudimos cargar tus favoritos. Comprueba tu conexión e inténtalo de nuevo.</p>
          <button type="button" className="accion-favoritos" onClick={() => setEstado('cargando')}>Reintentar</button>
        </div>
      )}
      {estado === 'listo' && total === 0 && (
        <section className="estado-favoritos">
          <h2>Aún no tienes favoritos</h2>
          <p>Explora el catálogo y pulsa el corazón para guardar los espacios que más te interesen.</p>
        </section>
      )}
      {total > 0 && (
        <div className="cuadricula-espacios">
          {visibles.map(espacio => (
            <SpaceCard key={espacio.id} espacio={espacio}
              urlImagenes={ORIGEN_API + '/api/spaces/' + espacio.id + '/images'} />
          ))}
        </div>
      )}
      {paginas > 1 && (
        <Pagination paginaActual={actual} totalPaginas={paginas} totalEspacios={total}
          desde={inicio + 1} hasta={inicio + visibles.length} onCambiarPagina={setPagina} />
      )}
    </main>
  )
}

export default Favorites
