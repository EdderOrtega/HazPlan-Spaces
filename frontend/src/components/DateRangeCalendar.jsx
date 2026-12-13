import { useState } from 'react'
import { cambiarMes, fechaLocal, formatearRango, hoyEnMonterrey, sumarDias } from './fechasBusqueda.js'
import './DateRangeCalendar.css'

const formatoMes = new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric' })
const formatoDia = new Intl.DateTimeFormat('es-MX', { dateStyle: 'full' })
const diasSemana = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

function estadoDia(fecha, hoy, disponibilidad) {
  if (disponibilidad.cargando) return 'consultando'
  if (disponibilidad.error) return 'sin información'
  if (fecha < hoy) return 'pasado'
  const ocupado = disponibilidad.ocupados.some(rango => rango.startDate <= fecha && fecha <= rango.endDate)
  return ocupado ? 'ocupado' : 'disponible'
}

function MesCalendario({ iso, hoy, inicio, fin, limite, alElegir, disponibilidad }) {
  const mes = fechaLocal(iso)
  const huecos = (mes.getDay() + 6) % 7
  const dias = new Date(mes.getFullYear(), mes.getMonth() + 1, 0, 12).getDate()
  const titulo = formatoMes.format(mes)

  return (
    <section className="calendario-mes" aria-label={titulo}>
      <h3>{titulo}</h3>
      <div className="calendario-cuadricula">
        {diasSemana.map(dia => <span key={dia} className="calendario-dia-semana">{dia}</span>)}
        {Array.from({ length: huecos }, (_, indice) => <span key={'hueco-' + indice} aria-hidden="true" />)}
        {Array.from({ length: dias }, (_, indice) => {
          const dia = indice + 1
          const fecha = iso.slice(0, 8) + String(dia).padStart(2, '0')
          const estado = disponibilidad && estadoDia(fecha, hoy, disponibilidad)
          const bloqueado = estado ? estado !== 'disponible' : fecha < hoy
          const excedeLimite = Boolean(limite && fecha > limite)
          const extremo = fecha === inicio ? (inicio === fin ? 'inicio y fin' : 'inicio') : fecha === fin ? 'fin' : ''
          const dentro = fecha > inicio && fecha < fin
          const seleccion = !bloqueado && (extremo || (dentro && 'dentro del rango'))
          const etiqueta = excedeLimite && !bloqueado ? 'fuera del límite de 366 días' : seleccion || estado
          return (
            <button type="button" key={fecha} className="calendario-dia"
              aria-label={formatoDia.format(fechaLocal(fecha)) + (estado ? ', ' + etiqueta : '')}
              aria-current={fecha === hoy ? 'date' : undefined} aria-pressed={Boolean(seleccion)}
              data-estado={estado} data-extremo={seleccion && extremo ? extremo : undefined}
              disabled={bloqueado || excedeLimite} onClick={() => alElegir(fecha)}>
              {dia}
            </button>
          )
        })}
      </div>
    </section>
  )
}

function FlechaCalendario({ siguiente }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={siguiente ? 'm9 6 6 6-6 6' : 'm15 6-6 6 6 6'} />
    </svg>
  )
}

function DateRangeCalendar({ rango, onAplicar, disponibilidad, mesVisible, onCambiarMes, onSeleccionar, mensaje }) {
  const hoy = disponibilidad?.hoy || hoyEnMonterrey()
  const mesActual = cambiarMes(hoy, 0)
  const [mesLocal, setMesLocal] = useState(() => cambiarMes(rango?.inicio >= hoy ? rango.inicio : hoy, 0))
  const [borrador, setBorrador] = useState(rango)
  const mes = mesVisible ?? mesLocal
  const setMes = onCambiarMes ?? setMesLocal
  const { inicio = '', fin = '' } = (onSeleccionar ? rango : borrador) ?? {}
  const limite = inicio && !fin ? sumarDias(inicio, 365) : ''
  const incompleto = inicio && !fin

  function elegir(fecha) {
    if (fecha < hoy || (limite && fecha > limite)) return
    const nuevo = !incompleto || fecha < inicio ? { inicio: fecha, fin: '' } : { inicio, fin: fecha }
    if (onSeleccionar) onSeleccionar(nuevo)
    else setBorrador(nuevo)
  }

  return (
    <div className="calendario-rango">
      <div className="calendario-navegacion">
        <button type="button" aria-label="Mes anterior" disabled={mes <= mesActual}
          onClick={() => setMes(cambiarMes(mes, -1))}><FlechaCalendario /></button>
        {mensaje ?? (
          <p aria-live="polite">{formatoMes.format(fechaLocal(mes))} / {formatoMes.format(fechaLocal(cambiarMes(mes, 1)))}</p>
        )}
        <button type="button" aria-label="Mes siguiente"
          onClick={() => setMes(cambiarMes(mes, 1))}><FlechaCalendario siguiente /></button>
      </div>
      <div className="calendario-meses" aria-busy={disponibilidad?.cargando}>
        {[mes, cambiarMes(mes, 1)].map(iso => (
          <MesCalendario key={iso} iso={iso} hoy={hoy} inicio={inicio} fin={fin} limite={limite}
            alElegir={elegir} disponibilidad={disponibilidad} />
        ))}
      </div>
      {onAplicar && <div className="calendario-pie">
        <p aria-live="polite">
          {inicio
            ? formatearRango({ inicio, fin: fin || inicio })
            : 'Selecciona la fecha inicial.'}
          {incompleto && <span>Elige la fecha final o pulsa Aplicar para buscar un solo día. Máximo 366 días.</span>}
        </p>
        <div className="calendario-acciones">
          <button type="button" className="calendario-secundario" disabled={!inicio} onClick={() => setBorrador(null)}>Limpiar fechas</button>
          <button type="button" className="calendario-principal"
            disabled={inicio ? inicio < hoy : !rango}
            onClick={() => onAplicar(inicio ? { inicio, fin: fin || inicio } : null)}>Aplicar</button>
        </div>
      </div>}
    </div>
  )
}

export default DateRangeCalendar
