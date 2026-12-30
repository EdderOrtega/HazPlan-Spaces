export const ORIGEN_API = import.meta.env.DEV ? 'http://localhost:8080' : ''

const eventosSesion = new EventTarget()

export function escucharSesionExpirada(escuchar) {
  eventosSesion.addEventListener('expirada', escuchar)
  return () => eventosSesion.removeEventListener('expirada', escuchar)
}

async function solicitar(ruta, opciones) {
  try {
    return await fetch(ORIGEN_API + ruta, { ...opciones, credentials: 'include' })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    const fallo = new Error('No se pudo conectar con el servidor.')
    fallo.tipo = 'conexion'
    throw fallo
  }
}

async function comprobarRespuesta(respuesta, mensajeError) {
  if (respuesta.ok) return

  const error = await respuesta.json().catch(() => null)
  const mensaje = error?.mensaje ?? error?.message
  const alternativa = {
    401: 'Necesitas iniciar sesión para realizar esta operación.',
    403: 'El servidor rechazó la operación. Comprueba tus permisos o vuelve a iniciar sesión.',
  }[respuesta.status] ?? mensajeError
  const fallo = new Error(typeof mensaje === 'string' && mensaje.trim() ? mensaje : alternativa)
  fallo.status = respuesta.status
  throw fallo
}

export async function obtenerTokenCsrf({ signal } = {}) {
  const respuesta = await solicitar('/api/auth/csrf', { signal, cache: 'no-store' })
  await comprobarRespuesta(respuesta, 'No se pudo obtener el token de seguridad.')
  const csrf = await respuesta.json().catch(() => null)
  if (typeof csrf?.headerName !== 'string' || !csrf.headerName || typeof csrf.token !== 'string' || !csrf.token) {
    const error = new Error('El servidor no proporcionó un token de seguridad válido.')
    error.tipo = 'csrf'
    throw error
  }
  return csrf
}

export async function enviarPeticion(ruta, opciones = {}, mensajeError = 'No se pudo completar la solicitud.') {
  const metodo = (opciones.method ?? 'GET').toUpperCase()
  const cabeceras = new Headers(opciones.headers)
  const modificacion = ['POST', 'PUT', 'DELETE'].includes(metodo)

  if (modificacion) {
    const csrf = await obtenerTokenCsrf({ signal: opciones.signal })
    opciones.signal?.throwIfAborted()
    cabeceras.set(csrf.headerName, csrf.token)
  }

  const respuesta = await solicitar(ruta, { ...opciones, method: metodo, headers: cabeceras })
  opciones.signal?.throwIfAborted()
  const panelEspacios = modificacion && (ruta === '/api/spaces' || ruta.startsWith('/api/spaces/'))
  const panelUsuarios = ruta === '/api/users' || ruta.startsWith('/api/users/')
  const panelCategorias = modificacion && (ruta === '/api/categories' || ruta.startsWith('/api/categories/'))
  const panelCaracteristicas = modificacion && (ruta === '/api/features' || ruta.startsWith('/api/features/'))
  const reservaciones = ruta === '/api/reservations' || ruta.startsWith('/api/reservations/')
  const favoritos = ruta === '/api/favorites' || ruta.startsWith('/api/favorites/')
  const elegibilidad = ruta.endsWith('/reviews/eligibility')
  if (respuesta.status === 401 && (reservaciones || elegibilidad || favoritos || panelEspacios || panelUsuarios || panelCategorias || panelCaracteristicas)) {
    eventosSesion.dispatchEvent(new Event('expirada'))
  }
  await comprobarRespuesta(respuesta, mensajeError)
  return respuesta
}
