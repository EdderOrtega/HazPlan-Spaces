import { useEffect, useRef, useState } from 'react'
import { enviarPeticion } from '../services/api.js'
import { formatearRango } from './fechasBusqueda.js'
import RatingStars from './RatingStars.jsx'

function fechas(reserva) {
  return formatearRango({ inicio: reserva.startDate, fin: reserva.endDate })
}

function mensajeError(error) {
  if (error.tipo === 'conexion') return 'No se pudo conectar con el servidor. Inténtalo de nuevo.'
  const mensajes = {
    400: error.message || 'Revisa los datos de tu valoración.',
    401: 'Tu sesión caducó. Inicia sesión de nuevo.',
    403: 'No se pudo validar la reserva o el permiso para publicar.',
    404: 'El espacio o la reserva ya no están disponibles.',
    409: 'Esta reserva ya tiene una valoración.',
  }
  return mensajes[error.status] || 'El servidor no pudo completar la operación. Inténtalo de nuevo.'
}

function ReviewForm({ ruta, alPublicar }) {
  const [reservas, setReservas] = useState(null)
  const [consulta, setConsulta] = useState(0)
  const [errorConsulta, setErrorConsulta] = useState('')
  const [reservaId, setReservaId] = useState(null)
  const [puntuacion, setPuntuacion] = useState(0)
  const [comentario, setComentario] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [confirmacion, setConfirmacion] = useState(false)
  const envio = useRef(null)

  useEffect(() => {
    const controlador = new AbortController()
    const { signal } = controlador
    async function cargarReservas() {
      setErrorConsulta('')
      try {
        const respuesta = await enviarPeticion(ruta + '/eligibility', { signal, cache: 'no-store' })
        const datos = await respuesta.json()
        if (signal.aborted) return
        const lista = datos.canReview ? datos.eligibleReservations : []
        setReservas(lista)
        setReservaId(lista[0]?.id ?? null)
      } catch (fallo) {
        if (!signal.aborted) setErrorConsulta(mensajeError(fallo))
      }
    }
    cargarReservas()
    return () => {
      controlador.abort()
      envio.current?.abort()
    }
  }, [ruta, consulta])

  async function publicar(evento) {
    evento.preventDefault()
    if (envio.current || !puntuacion || !reservaId) return
    envio.current = new AbortController()
    const { signal } = envio.current
    setEnviando(true)
    setConfirmacion(false)
    setError('')
    try {
      const respuesta = await enviarPeticion(ruta, {
        method: 'POST',
        signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reservationId: reservaId, rating: puntuacion, comment: comentario }),
      })
      if (respuesta.status !== 201) throw new Error()
      const resultado = await respuesta.json()
      if (signal.aborted) return
      alPublicar(resultado)
      setConfirmacion(true)
      setPuntuacion(0)
      setComentario('')
      setReservas(null)
      setConsulta(actual => actual + 1)
    } catch (fallo) {
      if (!signal.aborted) setError(mensajeError(fallo))
    } finally {
      envio.current = null
      if (!signal.aborted) setEnviando(false)
    }
  }

  return (
    <div className="aviso-valoracion">
      {confirmacion && <p role="status">Tu valoración se publicó correctamente.</p>}
      {errorConsulta ? (
        <div role="alert">{errorConsulta} <button onClick={() => setConsulta(consulta + 1)}>Reintentar reservas</button></div>
      ) : !reservas ? (
        <p role="status">Consultando tus reservas…</p>
      ) : reservas.length === 0 ? (
        <p>Para valorar este espacio necesitas una reserva finalizada que aún no hayas valorado.</p>
      ) : (
        <form onSubmit={publicar} aria-label="Valorar este espacio">
          <fieldset disabled={enviando} className="campos-valoracion">
            <legend>Valora tu visita</legend>
            {reservas.length > 1 ? (
              <label>Reserva
                <select value={reservaId} onChange={e => setReservaId(Number(e.target.value))}>
                  {reservas.map(r => <option key={r.id} value={r.id}>{fechas(r)}</option>)}
                </select>
              </label>
            ) : <p>Reserva del {fechas(reservas[0])}</p>}
            <RatingStars valor={puntuacion} alCambiar={setPuntuacion} />
            <label htmlFor="comentario-valoracion">Comentario (opcional)</label>
            <textarea id="comentario-valoracion" rows="4" aria-describedby="contador-valoracion"
              value={comentario} onChange={e => setComentario([...e.target.value].slice(0, 2000).join(''))} />
            <small id="contador-valoracion">{[...comentario].length} / 2000</small>
            {error && <p role="alert">{error}</p>}
            <button type="submit" disabled={enviando}>{enviando ? 'Publicando…' : 'Publicar valoración'}</button>
          </fieldset>
        </form>
      )}
    </div>
  )
}

export default ReviewForm
