import { useEffect, useState } from 'react'
import { enviarPeticion } from '../services/api.js'
import DateRangeCalendar from './DateRangeCalendar.jsx'
import { cambiarMes, diasInclusivos, fechaISO, fechaLocal, formatearFecha, hoyEnMonterrey, sumarDias } from './fechasBusqueda.js'
import './SpaceAvailability.css'

function fechaValida(fecha) {
  return typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && fechaISO(fechaLocal(fecha)) === fecha
}

function validarRango({ inicio, fin }, hoy) {
  if (!fechaValida(inicio) || !fechaValida(fin) || inicio > fin) return 'El rango de fechas no es válido.'
  if (inicio < hoy) return 'La fecha inicial no puede ser anterior a hoy en Monterrey.'
  if (diasInclusivos(inicio, fin) > 366) return 'Puedes seleccionar un máximo de 366 días, incluidos ambos extremos.'
  return ''
}

function hayOcupacion({ inicio, fin }, ocupados) {
  return ocupados.some(rango => rango.startDate <= fin && rango.endDate >= inicio)
}

async function consultar(espacioId, inicio, fin, signal) {
  const parametros = new URLSearchParams({ startDate: inicio, endDate: fin })
  const ruta = '/api/spaces/' + encodeURIComponent(espacioId) + '/availability?' + parametros
  const respuesta = await enviarPeticion(ruta, { signal, cache: 'no-store' })
  const { spaceId, startDate, endDate, today, occupiedRanges } = await respuesta.json()
  if (spaceId !== espacioId || startDate !== inicio || endDate !== fin || !fechaValida(today) ||
    !Array.isArray(occupiedRanges) || !occupiedRanges.every(rango =>
      fechaValida(rango?.startDate) && fechaValida(rango.endDate) && inicio <= rango.startDate &&
      rango.startDate <= rango.endDate && rango.endDate <= fin)) {
    throw new Error('Respuesta de disponibilidad incompleta.')
  }
  return { inicio, fin, hoy: today, ocupados: occupiedRanges }
}

function mensajeError(error) {
  if (error.tipo === 'conexion') return 'No pudimos conectar con el servidor. Comprueba tu conexión.'
  if (error.status === 404) return 'Este espacio ya no existe.'
  if (error.status === 400) return 'El periodo solicitado no es válido.'
  return 'No pudimos consultar la disponibilidad de este espacio.'
}

const rangoOcupado = 'El rango incluye fechas ocupadas. Elige otro periodo.'

function SpaceAvailability({ espacioId, rangoInicial, rango, onSeleccionar }) {
  const [consulta, setConsulta] = useState(() => {
    const hoy = hoyEnMonterrey()
    const inicio = fechaValida(rangoInicial?.inicio) && rangoInicial.inicio > hoy ? rangoInicial.inicio : hoy
    return { mes: cambiarMes(inicio, 0), candidato: rangoInicial }
  })
  const [periodo, setPeriodo] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [eligiendoFin, setEligiendoFin] = useState(false)
  const { mes } = consulta

  useEffect(() => {
    const controlador = new AbortController()
    const { signal } = controlador
    const { candidato, seleccionAnterior } = consulta

    async function cargar() {
      try {
        const finMeses = sumarDias(cambiarMes(mes, 2), -1)
        let datos = consulta.periodoVisible ?? await consultar(espacioId, mes, finMeses, signal)
        if (signal.aborted) return

        // Una búsqueda o una selección entre meses lejanos puede exceder la vista actual.
        if (candidato && !validarRango(candidato, datos.hoy) &&
          (candidato.inicio < datos.inicio || candidato.fin > datos.fin) && !hayOcupacion(candidato, datos.ocupados)) {
          const completo = await consultar(espacioId, candidato.inicio, candidato.fin, signal)
          if (signal.aborted) return
          datos = { ...datos, hoy: completo.hoy, ocupados: [...datos.ocupados, ...completo.ocupados] }
        }

        setPeriodo(datos)
        if (seleccionAnterior && (seleccionAnterior.inicio < datos.hoy || hayOcupacion(seleccionAnterior, datos.ocupados))) {
          onSeleccionar(null)
          setAviso('Tu selección ya no está disponible. Elige nuevas fechas.')
        } else if (candidato) {
          const motivo = validarRango(candidato, datos.hoy)
          if (motivo) setAviso(motivo)
          else if (hayOcupacion(candidato, datos.ocupados)) setAviso(rangoOcupado)
          else {
            onSeleccionar(candidato)
            setEligiendoFin(false)
          }
        }
      } catch (fallo) {
        if (signal.aborted) return
        if (fallo.status === 404) onSeleccionar(null)
        setError(mensajeError(fallo))
      } finally {
        if (!signal.aborted) setCargando(false)
      }
    }

    cargar()
    return () => controlador.abort()
  }, [consulta, mes, espacioId, onSeleccionar])

  function solicitar(nuevaConsulta) {
    setAviso('')
    setError('')
    setCargando(true)
    setConsulta(nuevaConsulta)
  }

  function elegir({ inicio, fin }) {
    if (cargando || error || !periodo) return
    const candidato = { inicio, fin: fin || inicio }
    const motivo = validarRango(candidato, periodo.hoy)
    if (motivo) return setAviso(motivo)
    if (hayOcupacion(candidato, periodo.ocupados)) return setAviso(rangoOcupado)
    if (inicio < periodo.inicio || candidato.fin > periodo.fin) {
      solicitar({ mes, candidato, seleccionAnterior: rango, periodoVisible: periodo })
      return
    }
    setAviso('')
    onSeleccionar(candidato)
    setEligiendoFin(!fin)
  }

  const inicio = rango?.inicio
  const fin = rango?.fin
  const ampliable = eligiendoFin && inicio && inicio === fin
  const dias = rango ? diasInclusivos(inicio, fin) : 0

  let mensaje
  if (cargando) {
    mensaje = <p role="status">{consulta.periodoVisible ? 'Comprobando el rango completo…'
      : periodo ? 'Consultando los nuevos meses…' : 'Consultando disponibilidad…'}</p>
  } else if (error || aviso) {
    mensaje = (
      <div className="disponibilidad-aviso">
        <p role="alert">{error || aviso}</p>
        {error && <button type="button" onClick={() => solicitar({ ...consulta })}>Reintentar</button>}
      </div>
    )
  }

  return (
    <section className="disponibilidad-espacio" aria-labelledby="titulo-disponibilidad">
      <h2 id="titulo-disponibilidad">Consulta la disponibilidad</h2>
      <p>Selecciona un día o elige una fecha de inicio y otra de fin. Puedes elegir hasta 366 días.</p>
      <div className="disponibilidad-contenido">
        <div>
          <DateRangeCalendar mesVisible={mes} onCambiarMes={nuevo => solicitar({ mes: nuevo, seleccionAnterior: rango })}
            rango={ampliable ? { inicio, fin: '' } : rango} onSeleccionar={elegir} mensaje={mensaje}
            disponibilidad={{ ...periodo, cargando, error }} />
          <ul className="disponibilidad-leyenda" aria-label="Estados del calendario">
            <li><span data-estado="disponible" />Disponible</li>
            <li><span data-estado="ocupado" />Ocupado</li>
            <li><span data-estado="pasado" />Pasado</li>
            <li><span className="leyenda-extremo" />Inicio y fin</li>
            <li><span className="leyenda-intermedio" />Días intermedios</li>
          </ul>
        </div>

        <aside className="disponibilidad-resumen" aria-labelledby="titulo-seleccion">
          <h3 id="titulo-seleccion">Tu selección</h3>
          <div aria-live="polite">
            {rango ? (
              <dl>
                <div><dt>Inicio</dt><dd><time dateTime={inicio}>{formatearFecha(inicio)}</time></dd></div>
                <div><dt>Fin</dt><dd><time dateTime={fin}>{formatearFecha(fin)}</time></dd></div>
                <div><dt>Duración</dt><dd>{dias} {dias === 1 ? 'día' : 'días'}</dd></div>
              </dl>
            ) : <p>Elige una fecha disponible para comenzar.</p>}
          </div>
          {ampliable && !cargando && !error && (
            <p>Puedes ampliar la selección hasta el {formatearFecha(sumarDias(inicio, 365))}.</p>
          )}
          <button type="button" disabled={!rango || cargando} onClick={() => {
            setAviso('')
            onSeleccionar(null)
            if (error) solicitar({ mes })
          }}>Limpiar selección</button>
          <button type="button" className="disponibilidad-reservar" disabled>Reservar espacio</button>
          <p className="disponibilidad-proximamente">Las reservas estarán disponibles próximamente.</p>
        </aside>
      </div>
    </section>
  )
}

export default SpaceAvailability
