import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { enviarPeticion } from '../services/api.js'
import { formatearFecha } from '../components/fechasBusqueda.js'
import './ReservationSuccess.css'

const pesos = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', currencyDisplay: 'code' })

function importe(valor) {
  return valor == null ? 'No registrado' : pesos.format(valor)
}

function ReservationSuccess() {
  const { usuario, cargando, error, verificarSesion } = useAuth()
  const { id } = useParams()
  const { pathname } = useLocation()
  if (cargando) return <main className="exito-reserva" role="status">Comprobando sesión…</main>
  if (error) return <main className="exito-reserva">
    <p role="alert">No pudimos comprobar tu sesión.</p>
    <button onClick={() => verificarSesion()}>Reintentar</button>
  </main>
  if (!usuario) return <Navigate to="/login" replace state={{ origen: pathname }} />
  return <Comprobante key={usuario.id + '-' + id} id={id} />
}

function Comprobante({ id }) {
  const { state } = useLocation()
  const [reserva, setReserva] = useState(null)
  const [fallo, setFallo] = useState('')
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    const controlador = new AbortController()
    const { signal } = controlador
    async function consultar() {
      setFallo('')
      if (!/^[1-9]\d*$/.test(id)) {
        setFallo('Reservación no encontrada.')
        return
      }
      try {
        const respuesta = await enviarPeticion('/api/reservations/' + id, { signal, cache: 'no-store' })
        const datos = await respuesta.json()
        if (String(datos.id) !== id) throw new Error()
        if (!signal.aborted) setReserva(datos)
      } catch (error) {
        if (signal.aborted) return
        const mensajes = {
          400: 'Número de reservación inválido.',
          403: 'No tienes permiso para consultar esta reservación.',
          404: 'Reservación no encontrada.',
          500: 'El servidor no pudo consultar la reservación.',
        }
        setFallo(mensajes[error.status] || 'No pudimos consultar tu reservación. Comprueba la conexión.')
      }
    }
    consultar()
    return () => controlador.abort()
  }, [id, intento])

  const diferencia = reserva?.totalPrice != null && Number.isSafeInteger(state?.estimado)
    ? Math.round(reserva.totalPrice * 100) - state.estimado : 0

  return (
    <main className="exito-reserva">
      {fallo ? (
        <>
          <p role="alert">{fallo}</p>
          <button onClick={() => setIntento(intento + 1)}>Reintentar</button>
        </>
      ) : !reserva ? (
        <p role="status">Consultando reservación…</p>
      ) : (
        <>
          <span className="marca-exito" aria-hidden="true">✓</span>
          <h1>¡Reservación realizada con éxito!</h1>
          <p>Reservación #{reserva.id}</p>
          <h2>{reserva.spaceName}</h2>
          <p>{reserva.location}</p>
          <dl>
            <div><dt>Fecha de entrada</dt><dd>{formatearFecha(reserva.startDate)}</dd></div>
            <div><dt>Fecha de salida</dt><dd>{formatearFecha(reserva.endDate)}</dd></div>
            <div><dt>Días reservados</dt><dd>{reserva.days}</dd></div>
            <div><dt>Tarifa diaria</dt><dd>{importe(reserva.dailyPrice)}</dd></div>
            <div><dt>Total definitivo</dt><dd>{importe(reserva.totalPrice)}</dd></div>
          </dl>
          {diferencia !== 0 && <p role="status">
            El total definitivo es {importe(Math.abs(diferencia) / 100)} {diferencia > 0 ? 'mayor' : 'menor'} que
            el estimado de {importe(state.estimado / 100)}.
          </p>}
        </>
      )}
      <nav aria-label="Después de la reservación">
        <Link to="/reservaciones">Ver mis reservaciones</Link>
        <Link to="/">Volver al inicio</Link>
        {reserva && <Link to={'/espacios/' + reserva.spaceId}>Ver espacio</Link>}
      </nav>
    </main>
  )
}

export default ReservationSuccess
