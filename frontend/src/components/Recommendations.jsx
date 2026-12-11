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

function Recommendations({ seleccionadas, paginaActual, onCambiarPagina }) {
  const [catalogo, setCatalogo] = useState({ estado: 'cargando', espacios: [] })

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
  const filtrando = seleccionadas.length > 0
  const filtrados = filtrando
    ? catalogo.espacios.filter(espacio => seleccionadas.includes(espacio.category?.id))
    : catalogo.espacios
  const totalFiltrados = filtrados.length
  const totalPaginas = Math.ceil(totalFiltrados / ESPACIOS_POR_PAGINA)
  const inicio = (paginaActual - 1) * ESPACIOS_POR_PAGINA
  const visibles = filtrados.slice(inicio, inicio + ESPACIOS_POR_PAGINA)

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
      {catalogo.estado === 'listo' && filtrando && (
        <p className="resumen-filtros" role="status">
          Mostrando {totalFiltrados} de {totalEspacios} espacios disponibles.
        </p>
      )}
      {catalogo.estado === 'listo' && filtrando && totalEspacios > 0 && totalFiltrados === 0 && (
        <p className="estado-recomendaciones">No hay espacios en las categorías seleccionadas.</p>
      )}
      {totalFiltrados > 0 && (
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
            totalEspacios={totalFiltrados}
            desde={inicio + 1}
            hasta={inicio + visibles.length}
            onCambiarPagina={onCambiarPagina}
          />
        </>
      )}
    </section>
  )
}

export default Recommendations
