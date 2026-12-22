import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { enviarPeticion } from '../services/api.js'
import { formatearFecha, hoyEnMonterrey } from '../components/fechasBusqueda.js'
import './MyReservations.css'

const pesos = new Intl.NumberFormat('es-MX', {
  style: 'currency', currency: 'MXN', currencyDisplay: 'code',
})

function importe(valor) {
  return valor == null ? 'Precio no disponible' : pesos.format(valor)
}

function estadoReserva(reserva, hoy) {
  if (hoy < reserva.startDate) return 'Próxima'
  if (hoy > reserva.endDate) return 'Finalizada'
  return 'En curso'
}

function MyReservations() {
  const { usuario, cargando, error, verificarSesion } = useAuth()

  if (!cargando && !error && !usuario) {
    return <Navigate to="/login" state={{ origen: '/reservaciones' }} replace />
  }

  return (
    <main className="mis-reservaciones">
      <h1>Mis reservaciones</h1>
      {cargando ? (
        <p role="status">Comprobando sesión…</p>
      ) : error ? (
        <div className="mensaje-historial">
          <p role="alert">No pudimos comprobar tu sesión.</p>
          <button onClick={() => verificarSesion()}>Reintentar</button>
        </div>
      ) : (
        <Historial key={usuario.id} />
      )}
    </main>
  )
}

function Historial() {
  const { verificarSesion } = useAuth()
  const [reservas, setReservas] = useState(null)
  const [fallo, setFallo] = useState(false)
  const [intento, setIntento] = useState(0)
  const [hoy, setHoy] = useState(hoyEnMonterrey)

  useEffect(() => {
    window.scrollTo(0, 0)
    const reloj = setInterval(() => setHoy(hoyEnMonterrey()), 60000)
    function actualizar() {
      setHoy(hoyEnMonterrey())
      setReservas(null)
      setIntento(anterior => anterior + 1)
    }
    window.addEventListener('focus', actualizar)
    return () => {
      clearInterval(reloj)
      window.removeEventListener('focus', actualizar)
    }
  }, [])

  useEffect(() => {
    const controlador = new AbortController()
    const { signal } = controlador
    async function cargar() {
      setFallo(false)
      try {
        await verificarSesion()
        if (signal.aborted) return
        const respuesta = await enviarPeticion('/api/reservations', { signal, cache: 'no-store' })
        const datos = await respuesta.json()
        if (!Array.isArray(datos)) throw new Error()
        if (!signal.aborted) setReservas(datos)
      } catch {
        if (!signal.aborted) setFallo(true)
      }
    }
    cargar()
    return () => controlador.abort()
  }, [intento, verificarSesion])

  if (fallo) return (
    <div className="mensaje-historial">
      <p role="alert">No pudimos cargar tus reservaciones. Comprueba tu conexión.</p>
      <button onClick={() => setIntento(intento + 1)}>Reintentar</button>
    </div>
  )
  if (!reservas) return <p role="status">Cargando reservaciones…</p>
  if (!reservas.length) return (
    <div className="mensaje-historial">
      <p>Todavía no tienes reservaciones.</p>
      <Link to="/">Explorar espacios</Link>
    </div>
  )

  return (
    <div className="lista-historial">
      {reservas.map(reserva => (
        <article key={reserva.id} className="tarjeta-historial">
          <div className="cabecera-historial">
            <span>Reservación #{reserva.id}</span>
            <strong data-estado={estadoReserva(reserva, hoy)}>{estadoReserva(reserva, hoy)}</strong>
          </div>
          <h2>{reserva.spaceName}</h2>
          <p>{reserva.location}</p>
          <dl>
            <div><dt>Fecha inicial</dt><dd>{formatearFecha(reserva.startDate)}</dd></div>
            <div><dt>Fecha final</dt><dd>{formatearFecha(reserva.endDate)}</dd></div>
            <div><dt>Días reservados</dt><dd>{reserva.days}</dd></div>
            <div><dt>Fecha de registro</dt><dd>{formatearFecha(reserva.createdAt.slice(0, 10))}</dd></div>
            <div><dt>Tarifa diaria</dt><dd>{importe(reserva.dailyPrice)}</dd></div>
            <div><dt>Total acordado</dt><dd>{importe(reserva.totalPrice)}</dd></div>
          </dl>
          <div className="acciones-historial">
            <Link to={'/reservaciones/' + reserva.id + '/confirmacion'}>Ver reservación</Link>
            <Link to={'/espacios/' + reserva.spaceId}>Ver espacio</Link>
          </div>
        </article>
      ))}
    </div>
  )
}

export default MyReservations
