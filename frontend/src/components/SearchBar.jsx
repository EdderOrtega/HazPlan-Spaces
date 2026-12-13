import { useEffect, useId, useRef, useState } from 'react'
import DateRangeCalendar from './DateRangeCalendar.jsx'
import { limpiarTexto, sugerenciasDe } from './busquedaEspacios.js'
import { formatearRango } from './fechasBusqueda.js'
import './SearchBar.css'

function SearchBar({ borrador, sugerencias, activa, onCambiar, onBuscar, onLimpiar }) {
  const [mostrarSugerencias, setMostrarSugerencias] = useState(false)
  const [resaltada, setResaltada] = useState(-1)
  const [calendarioAbierto, setCalendarioAbierto] = useState(false)
  const buscador = useRef(null)
  const botonFechas = useRef(null)
  const calendario = useRef(null)
  const idLista = useId()
  const idCalendario = useId()
  const abierta = mostrarSugerencias && Boolean(limpiarTexto(borrador.texto))
  const opciones = abierta ? sugerenciasDe(borrador.texto, sugerencias) : []

  useEffect(() => {
    function cerrarFuera(evento) {
      if (!buscador.current?.contains(evento.target)) setMostrarSugerencias(false)
      if (!botonFechas.current?.contains(evento.target) && !calendario.current?.contains(evento.target)) {
        setCalendarioAbierto(false)
      }
    }

    document.addEventListener('click', cerrarFuera)
    return () => document.removeEventListener('click', cerrarFuera)
  }, [])

  useEffect(() => {
    if (calendarioAbierto) calendario.current?.focus()
  }, [calendarioAbierto])

  function completar(texto) {
    onCambiar({ ...borrador, texto })
    setMostrarSugerencias(false)
    setResaltada(-1)
  }

  function manejarTecla(evento) {
    const { key } = evento
    if (key === 'Escape' && abierta) {
      evento.preventDefault()
      setMostrarSugerencias(false)
      setResaltada(-1)
    } else if (key === 'ArrowDown' || key === 'ArrowUp') {
      const coincidentes = abierta ? opciones : sugerenciasDe(borrador.texto, sugerencias)
      if (!coincidentes.length) return
      evento.preventDefault()
      setMostrarSugerencias(true)
      const ultimo = coincidentes.length - 1
      setResaltada(indice => key === 'ArrowDown'
        ? (indice >= ultimo ? 0 : indice + 1)
        : (indice <= 0 || indice > ultimo ? ultimo : indice - 1))
    } else if (key === 'Enter' && opciones[resaltada]) {
      evento.preventDefault()
      completar(opciones[resaltada])
    }
  }

  function cerrarCalendario() {
    setCalendarioAbierto(false)
    botonFechas.current?.focus()
  }

  function enviar(evento) {
    evento.preventDefault()
    setMostrarSugerencias(false)
    setResaltada(-1)
    setCalendarioAbierto(false)
    onBuscar()
  }

  return (
    <section className="search-section" aria-labelledby="search-title">
      <div className="search-content">
        <h1 id="search-title">Encuentra tu próximo espacio.</h1>
        <p className="search-description">Reserva canchas, quintas y espacios para disfrutar tus mejores planes.</p>

        <form className="search-form" ref={buscador} onSubmit={enviar}>
          <div className="search-field search-field-text">
            <label htmlFor="buscar-espacio">Nombre o ubicación</label>
            <input id="buscar-espacio" type="text" name="busqueda" placeholder="Nombre, ciudad o categoría"
              role="combobox" autoComplete="off" aria-autocomplete="list" aria-expanded={Boolean(abierta)}
              aria-controls={abierta ? idLista : undefined}
              aria-activedescendant={opciones[resaltada] ? idLista + '-' + resaltada : undefined}
              value={borrador.texto} onFocus={() => setMostrarSugerencias(true)}
              onBlur={() => { setMostrarSugerencias(false); setResaltada(-1) }}
              onChange={evento => {
                onCambiar({ ...borrador, texto: evento.target.value })
                setMostrarSugerencias(true)
                setResaltada(-1)
              }}
              onKeyDown={manejarTecla} />
            {abierta && (
              <div className="search-suggestions">
                <ul id={idLista} role="listbox" aria-label="Sugerencias de búsqueda">
                  {opciones.map((opcion, indice) => (
                    <li key={opcion} id={idLista + '-' + indice} role="option" aria-selected={resaltada === indice}
                      onMouseDown={evento => evento.preventDefault()} onClick={() => completar(opcion)}>
                      {opcion}
                    </li>
                  ))}
                </ul>
                {!opciones.length && <p role="status">Sin sugerencias para este texto.</p>}
              </div>
            )}
          </div>

          <div className="search-field">
            <span>Fechas</span>
            <button type="button" className="search-date" ref={botonFechas}
              aria-expanded={calendarioAbierto} aria-controls={calendarioAbierto ? idCalendario : undefined}
              onClick={() => setCalendarioAbierto(abierto => !abierto)}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
                strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 3v4m12-4v4M3 10h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" />
              </svg>
              {borrador.rango ? formatearRango(borrador.rango) : 'Seleccionar fechas'}
            </button>
          </div>

          <div className="search-actions">
            <button type="submit" className="search-submit">Buscar espacios</button>
            <button type="button" className="search-clear" disabled={!borrador.texto && !borrador.rango && !activa}
              onClick={() => {
                setMostrarSugerencias(false)
                setResaltada(-1)
                setCalendarioAbierto(false)
                onLimpiar()
              }}>Limpiar búsqueda</button>
          </div>

          {calendarioAbierto && (
            <div className="search-calendar" id={idCalendario} ref={calendario} role="region"
              aria-label="Selector de rango de fechas" tabIndex={-1}
              onKeyDown={evento => {
                if (evento.key === 'Escape') cerrarCalendario()
              }}>
              <DateRangeCalendar rango={borrador.rango} onAplicar={rango => {
                onCambiar({ ...borrador, rango })
                cerrarCalendario()
              }} />
            </div>
          )}
        </form>
      </div>
    </section>
  )
}

export default SearchBar
