import { useEffect, useState } from 'react'
import Pagination from './Pagination.jsx'
import SpaceCard from './SpaceCard.jsx'
import './Recommendations.css'

const API_ESPACIOS = 'http://localhost:8080/api/spaces'
const ESPACIOS_POR_PAGINA = 10

function ordenarEspacios(espacios) {
  const unicos = [...new Map(
    espacios.filter(espacio => espacio?.id != null).map(espacio => [espacio.id, espacio]),
  ).values()]

  for (let i = unicos.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const espacio = unicos[i]
    unicos[i] = unicos[j]
    unicos[j] = espacio
  }

  return unicos
}

function Recommendations() {
  const [catalogo, setCatalogo] = useState({ estado: 'cargando', espacios: [] })
  const [paginaActual, setPaginaActual] = useState(1)

  useEffect(() => {
    const controlador = new AbortController()

    async function cargarEspacios() {
      try {
        const respuesta = await fetch(API_ESPACIOS, { signal: controlador.signal })
        if (!respuesta.ok) throw new Error('No se pudo cargar el catálogo')

        const espacios = await respuesta.json()
        if (!Array.isArray(espacios)) throw new Error('El catálogo no es válido')
        if (!controlador.signal.aborted) {
          setCatalogo({ estado: 'listo', espacios: ordenarEspacios(espacios) })
        }
      } catch {
        if (!controlador.signal.aborted) {
          setCatalogo({ estado: 'error', espacios: [] })
        }
      }
    }

    cargarEspacios()
    return () => controlador.abort()
  }, [])

  const totalEspacios = catalogo.espacios.length
  const totalPaginas = Math.ceil(totalEspacios / ESPACIOS_POR_PAGINA)
  const inicio = (paginaActual - 1) * ESPACIOS_POR_PAGINA
  const visibles = catalogo.espacios.slice(inicio, inicio + ESPACIOS_POR_PAGINA)

  return (
    <section className="recommendations" aria-labelledby="recommendations-title">
      <h2 id="recommendations-title">Espacios recomendados</h2>
      {catalogo.estado === 'cargando' && (
        <p className="estado-recomendaciones" role="status">Cargando espacios…</p>
      )}
      {catalogo.estado === 'error' && (
        <p className="estado-recomendaciones" role="alert">
          No pudimos cargar los espacios. Comprueba tu conexión e inténtalo de nuevo.
        </p>
      )}
      {catalogo.estado === 'listo' && totalEspacios === 0 && (
        <p className="estado-recomendaciones" role="status">Aún no hay espacios registrados.</p>
      )}
      {totalEspacios > 0 && (
        <>
          <div className="cuadricula-espacios">
            {visibles.map(espacio => (
              <SpaceCard
                key={espacio.id}
                espacio={espacio}
                urlImagenes={API_ESPACIOS + '/' + encodeURIComponent(espacio.id) + '/images'}
              />
            ))}
          </div>
          <Pagination
            paginaActual={paginaActual}
            totalPaginas={totalPaginas}
            totalEspacios={totalEspacios}
            desde={inicio + 1}
            hasta={inicio + visibles.length}
            onCambiarPagina={setPaginaActual}
          />
        </>
      )}
    </section>
  )
}

export default Recommendations
