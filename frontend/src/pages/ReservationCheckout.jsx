import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { consultarUsuario, useAuth } from '../context/AuthContext.jsx'
import SpacePolicies from '../components/SpacePolicies.jsx'
import { FotoEspacio } from '../components/SpaceCard.jsx'
import { enviarPeticion, ORIGEN_API } from '../services/api.js'
import { consultar, estimarPrecio, hayOcupacion, mensajeError, validarRango } from '../components/disponibilidad.js'
import { diasInclusivos, formatearFecha, hoyEnMonterrey } from '../components/fechasBusqueda.js'
import './ReservationCheckout.css'

const ocupado = 'El periodo ya no está disponible. Vuelve al espacio y selecciona otras fechas.'

async function comprobarEspacio(id, inicio, fin, signal) {
  const respuesta = await enviarPeticion('/api/spaces/' + id, { signal, cache: 'no-store' })
  const espacio = await respuesta.json()
  if (espacio.id !== id || !espacio.name || !Number.isFinite(espacio.price) || espacio.price <= 0) {
    throw new Error()
  }
  const datos = await consultar(id, inicio, fin, signal)
  const fechas = { inicio, fin }
  if (validarRango(fechas, datos.hoy) || hayOcupacion(fechas, datos.ocupados)) return null
  return espacio
}

function ReservationCheckout() {
  const { usuario } = useAuth()
  const { id } = useParams()
  const { search, key } = useLocation()
  const [intento, setIntento] = useState(0)
  return <Confirmacion key={[key, intento, usuario?.id].join('-')} id={id} parametros={new URLSearchParams(search)}
    reintentar={() => setIntento(intento + 1)} />
}

function Confirmacion({ id, parametros, reintentar }) {
  const { usuario, autenticado, cargando, error, verificarSesion } = useAuth()
  const [verificada, setVerificada] = useState(false)
  const [espacio, setEspacio] = useState(null)
  const [fallo, setFallo] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [procesando, setProcesando] = useState(false)
  const solicitud = useRef(null)
  const navegar = useNavigate()
  const espacioId = Number(id)
  const idValido = /^[1-9]\d*$/.test(id) && Number.isSafeInteger(espacioId)
  const inicio = parametros.get('startDate')
  const fin = parametros.get('endDate')
  const rango = { inicio, fin }
  const clave = ['reserva-pendiente', usuario?.id, id, inicio, fin].join(':')
  const [pendiente, setPendiente] = useState(() => {
    try {
      return sessionStorage.getItem(clave)
    } catch {
      return null
    }
  })

  function guardarPendiente(estimacion) {
    if (estimacion == null) setPendiente(null)
    try {
      if (estimacion == null) sessionStorage.removeItem(clave)
      else sessionStorage.setItem(clave, estimacion)
    } catch {
      // Si el navegador bloquea el almacenamiento, se conserva el estado en memoria.
    }
  }

  const invalido = !idValido ? 'El identificador del espacio no es válido.'
    : parametros.getAll('startDate').length !== 1 || parametros.getAll('endDate').length !== 1
      ? 'Indica una fecha de inicio y una fecha final.'
      : validarRango(rango, hoyEnMonterrey())

  useEffect(() => {
    let activo = true
    async function verificar() {
      if (solicitud.current) return
      setVerificada(false)
      await verificarSesion()
      if (activo) setVerificada(true)
    }
    verificar()
    window.addEventListener('focus', verificar)
    return () => {
      activo = false
      solicitud.current?.abort()
      window.removeEventListener('focus', verificar)
    }
  }, [verificarSesion])

  const lista = verificada && !cargando && !error
  useEffect(() => {
    if (!lista || !autenticado || invalido || pendiente) return
    setEspacio(null)
    setFallo('')
    const controlador = new AbortController()
    const { signal } = controlador
    async function comprobar() {
      try {
        const actual = await comprobarEspacio(espacioId, inicio, fin, signal)
        if (signal.aborted) return
        if (actual) setEspacio(actual)
        else setFallo(ocupado)
      } catch (error) {
        if (!signal.aborted) setFallo(mensajeError(error))
      }
    }
    comprobar()
    return () => controlador.abort()
  }, [lista, autenticado, invalido, espacioId, inicio, fin, pendiente])

  if (lista && !autenticado) {
    return <Navigate to="/login" replace state={invalido ? null : { reserva: { espacioId, inicio, fin } }} />
  }

  const aviso = error ? 'No pudimos verificar tu sesión.' : invalido || fallo
  const habilitado = lista && autenticado && (pendiente || espacio) && !aviso && !procesando

  async function confirmar() {
    if (!habilitado || solicitud.current) return
    solicitud.current = new AbortController()
    const { signal } = solicitud.current
    setProcesando(true)
    setMensaje('')
    const estimado = pendiente ? Number(pendiente) : Math.round(espacio.price * 100) * diasInclusivos(inicio, fin)

    function mostrarReserva(id) {
      if (signal.aborted) return
      guardarPendiente(null)
      navegar('/reservaciones/' + id + '/confirmacion', {
        replace: true, state: { estimado },
      })
    }

    async function comprobarResultado() {
      try {
        const respuesta = await enviarPeticion('/api/reservations', { signal, cache: 'no-store' })
        const historial = await respuesta.json()
        const encontrada = historial.find(r => r.spaceId === espacioId && r.startDate === inicio && r.endDate === fin)
        if (encontrada) {
          mostrarReserva(encontrada.id)
        } else {
          guardarPendiente(null)
          setMensaje('La reservación no aparece en tu historial. Puedes volver a confirmar para comprobar la disponibilidad e intentarlo de nuevo.')
        }
      } catch {
        setPendiente(String(estimado))
        setMensaje('Aún no sabemos si se registró la reservación. Comprueba el resultado cuando recuperes la conexión.')
      }
    }

    try {
      const cuenta = await consultarUsuario(signal)
      if (cuenta.id !== usuario.id) {
        await verificarSesion()
        return
      }
      if (pendiente) {
        await comprobarResultado()
        return
      }
      const actual = await comprobarEspacio(espacioId, inicio, fin, signal)
      if (!actual) {
        setFallo(ocupado)
        return
      }
      if (actual.price !== espacio.price) {
        setEspacio(actual)
        setMensaje('La tarifa cambió. Revisa el nuevo total y vuelve a confirmar la reservación.')
        return
      }

      try {
        guardarPendiente(String(estimado))
        const respuesta = await enviarPeticion('/api/reservations', {
          method: 'POST', signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ spaceId: espacioId, startDate: inicio, endDate: fin }),
        })
        if (respuesta.status !== 201) {
          setPendiente(String(estimado))
          setMensaje('El servidor no confirmó el registro. Comprueba el resultado antes de continuar.')
          return
        }
        const reserva = await respuesta.json()
        if (Number.isSafeInteger(reserva.id) && reserva.id > 0) mostrarReserva(reserva.id)
        else await comprobarResultado()
      } catch (error) {
        if (signal.aborted) return
        if (error.status || error.tipo === 'csrf') {
          guardarPendiente(null)
          throw error
        }
        await comprobarResultado()
      }
    } catch (error) {
      if (signal.aborted) return
      if (error.status === 401 || error.status === 403) await verificarSesion()
      if (error.status === 409) setFallo(ocupado)
      else if (error.status === 400 || error.status === 404) setFallo(mensajeError(error))
      else if (error.status === 403 || error.tipo === 'csrf') setMensaje('Solicitud no autorizada. Comprueba tu sesión e inténtalo de nuevo.')
      else if (error.status >= 500) setMensaje('Error interno del servidor. Inténtalo más tarde.')
      else setMensaje('No se pudo conectar con el servidor. Comprueba tu conexión.')
    } finally {
      solicitud.current = null
      if (!signal.aborted) setProcesando(false)
    }
  }

  const volver = idValido ? '/espacios/' + id : '/'
  return (
    <main className="pagina-reservacion">
      <h1>Confirmar reservación</h1>
      {aviso ? (
        <div className="bloque-reserva">
          <p role="alert">{aviso}</p>
          {!invalido && <button onClick={reintentar}>Reintentar</button>}
        </div>
      ) : lista && pendiente ? (
        <p role="status">Hay una reservación pendiente de verificar para estas fechas. Comprueba el resultado antes de continuar.</p>
      ) : !lista || !espacio ? (
        <p role="status">Comprobando sesión y disponibilidad…</p>
      ) : (
        <Resumen usuario={usuario} espacio={espacio} rango={rango} />
      )}
      {mensaje && <p className="aviso-reserva" role="alert">{mensaje}</p>}
      <div className="acciones-reserva">
        <Link to={volver} state={invalido ? null : { rango }}>
          {idValido ? 'Volver al espacio' : 'Volver al inicio'}
        </Link>
        <button disabled={!habilitado} onClick={confirmar}>
          {procesando ? (pendiente ? 'Comprobando resultado...' : 'Registrando reservación...')
            : pendiente ? 'Comprobar resultado' : 'Confirmar reservación'}
        </button>
      </div>
    </main>
  )
}

function Resumen({ usuario, espacio, rango }) {
  const { inicio, fin } = rango
  const dias = diasInclusivos(inicio, fin)
  const precio = estimarPrecio(espacio.price, dias)

  return (
    <div className="columnas-reserva">
      <div>
        <section className="bloque-reserva">
          <h2>Datos de la reservación</h2>
          <div className="identidad-reserva">
            <label>Nombre<input readOnly value={usuario.firstName} /></label>
            <label>Apellido<input readOnly value={usuario.lastName} /></label>
            <label>Correo electrónico<input readOnly value={usuario.email} /></label>
          </div>
        </section>
        <section className="bloque-reserva">
          <h2>Fechas seleccionadas</h2>
          <dl>
            <div><dt>Fecha de entrada</dt><dd><time dateTime={inicio}>{formatearFecha(inicio)}</time></dd></div>
            <div><dt>Fecha de salida</dt><dd><time dateTime={fin}>{formatearFecha(fin)}</time></dd></div>
            <div><dt>Duración</dt><dd>{dias} {dias === 1 ? 'día' : 'días'}</dd></div>
          </dl>
          <Link to={'/espacios/' + espacio.id} state={{ rango }}>Cambiar fechas</Link>
        </section>
        <SpacePolicies espacioId={espacio.id} ocultarVacias />
      </div>
      <div>
        <article className="espacio-reserva">
          <FotoEspacio urlImagenes={ORIGEN_API + '/api/spaces/' + espacio.id + '/images'} nombreEspacio={espacio.name} />
          <div className="contenido-tarjeta-espacio">
            {espacio.category?.title && <span className="etiqueta-categoria-espacio">{espacio.category.title}</span>}
            <h2>{espacio.name}</h2>
            <p className="ubicacion-tarjeta-espacio">{espacio.location}</p>
            <p className="descripcion-tarjeta-espacio">{espacio.description}</p>
          </div>
        </article>
        <section className="bloque-reserva">
          <h2>Resumen del precio</h2>
          <dl>
            <div><dt>Precio por día</dt><dd>{precio.diario}</dd></div>
            <div><dt>Cantidad de días</dt><dd>{dias}</dd></div>
            <div className="total-reserva"><dt>Total estimado</dt><dd>{precio.total}</dd></div>
          </dl>
          <p className="nota-reserva">El servidor calculará el importe definitivo al registrar la reservación.</p>
        </section>
      </div>
    </div>
  )
}

export default ReservationCheckout
