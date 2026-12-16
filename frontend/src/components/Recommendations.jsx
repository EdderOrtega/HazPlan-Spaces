import { useEffect, useState } from 'react'
import Pagination from './Pagination.jsx'
import SpaceCard from './SpaceCard.jsx'
import { formatearRango } from './fechasBusqueda.js'
import { enviarPeticion, ORIGEN_API } from '../services/api.js'
import './Recommendations.css'

const ESPACIOS_POR_PAGINA = 10

function Recommendations({ catalogo, filtrados, busqueda, activa, disponibilidad, categoriasActivas,
  paginaActual, onCambiarPagina, onLimpiarBusqueda, onLimpiarFiltros, onReintentar }) {
  const [resumen, setResumen] = useState(null)
  const [errorResumen, setErrorResumen] = useState(false)

  useEffect(() => {
    if (catalogo.estado !== 'listo' || !catalogo.espacios.length) return
    const controlador = new AbortController()
    const { signal } = controlador

    async function cargarResumen() {
      try {
        const respuesta = await enviarPeticion('/api/spaces/reviews/summary', { signal, cache: 'no-store' })
        const datos = await respuesta.json()
        if (!signal.aborted) setResumen(new Map(datos.map(item => [item.spaceId, item])))
      } catch {
        if (!signal.aborted) setErrorResumen(true)
      }
    }

    cargarResumen()
    return () => controlador.abort()
  }, [catalogo])

  const totalEspacios = catalogo.espacios.length
  const filtrando = categoriasActivas.length > 0
  const cargando = catalogo.estado === 'cargando' || disponibilidad.estado === 'cargando'
  const conResultados = catalogo.estado === 'listo' && (!busqueda.rango || disponibilidad.estado === 'listo')
  const totalFiltrados = filtrados.length
  const totalPaginas = Math.ceil(totalFiltrados / ESPACIOS_POR_PAGINA)
  const inicio = (paginaActual - 1) * ESPACIOS_POR_PAGINA
  const visibles = filtrados.slice(inicio, inicio + ESPACIOS_POR_PAGINA)

  return (
    <section className="recommendations" aria-labelledby="recommendations-title">
      <h2 id="recommendations-title">{activa ? 'Resultados de búsqueda' : 'Espacios recomendados'}</h2>
      {(activa || filtrando) && (
        <div className="criterios-busqueda">
          <ul aria-label="Criterios aplicados">
            {busqueda.texto && <li><strong>Texto</strong> {busqueda.texto}</li>}
            {busqueda.rango && <li><strong>Fechas</strong> {formatearRango(busqueda.rango)}</li>}
            {filtrando && <li><strong>Categorías</strong> {categoriasActivas.map(categoria => categoria.title).join(', ')}</li>}
          </ul>
          <div>
            {activa && <button type="button" onClick={onLimpiarBusqueda}>Limpiar búsqueda</button>}
            {filtrando && <button type="button" onClick={onLimpiarFiltros}>Limpiar filtros</button>}
          </div>
        </div>
      )}
      {cargando && (
        <p className="estado-recomendaciones" role="status">
          {disponibilidad.estado === 'cargando' ? 'Consultando disponibilidad…' : 'Cargando espacios…'}
        </p>
      )}
      {catalogo.estado === 'error' && (
        <p className="estado-recomendaciones" role="alert">
          No pudimos cargar los espacios. Comprueba tu conexión e inténtalo de nuevo.
        </p>
      )}
      {disponibilidad.estado === 'error' && (
        <div className="estado-recomendaciones error-disponibilidad">
          <p role="alert">{disponibilidad.mensaje}</p>
          <button type="button" onClick={onReintentar}>Reintentar disponibilidad</button>
        </div>
      )}
      {conResultados && (activa || filtrando) && (
        <p className="resumen-filtros" role="status">
          Coinciden {totalFiltrados} de {totalEspacios} espacios del catálogo.
        </p>
      )}
      {conResultados && totalFiltrados === 0 && (
        <p className="estado-recomendaciones" role="status">
          {totalEspacios === 0 ? 'Aún no hay espacios registrados.'
            : activa ? 'No hay espacios que coincidan con esta búsqueda.'
              : 'No hay espacios en las categorías seleccionadas.'}
        </p>
      )}
      {conResultados && visibles.length > 0 && (
        <>
          {errorResumen && <p role="status">No se pudieron cargar las valoraciones del catálogo.</p>}
          <div className="cuadricula-espacios">
            {visibles.map(espacio => (
              <SpaceCard
                key={espacio.id}
                espacio={espacio}
                valoracion={resumen?.get(espacio.id)}
                rango={busqueda.rango}
                urlImagenes={ORIGEN_API + '/api/spaces/' + encodeURIComponent(espacio.id) + '/images'}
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
