import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { enviarPeticion, escucharSesionExpirada, obtenerTokenCsrf } from '../services/api.js'

const AuthContext = createContext(null)

export async function consultarUsuario(signal) {
  const respuesta = await enviarPeticion('/api/auth/me', { signal, cache: 'no-store' })
  const usuario = await respuesta.json()
  if (usuario?.id == null || typeof usuario.email !== 'string') {
    throw new Error('No se pudieron comprobar los datos de la sesión.')
  }
  return usuario
}

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState({ usuario: null, cargando: true, error: null })
  const consulta = useRef(null)

  const actualizarUsuario = useCallback((usuario, expirada = false) => {
    consulta.current?.controlador.abort()
    consulta.current = null
    setSesion({ usuario, cargando: false, error: null, expirada })
  }, [])

  const verificarSesion = useCallback(() => {
    if (consulta.current) return consulta.current.resultado

    const controlador = new AbortController()
    const { signal } = controlador
    const resultado = consultarUsuario(signal).then(usuario => {
      if (!signal.aborted) setSesion({ usuario, cargando: false, error: null })
    }).catch(error => {
      if (signal.aborted) return
      if (error.status === 401) {
        setSesion({ usuario: null, cargando: false, error: null })
      } else {
        setSesion(anterior => ({ ...anterior, cargando: false, error }))
      }
    }).finally(() => {
      if (consulta.current?.controlador === controlador) consulta.current = null
    })

    consulta.current = { controlador, resultado }
    return resultado
  }, [])

  useEffect(() => {
    verificarSesion()
    const dejarDeEscuchar = escucharSesionExpirada(() => actualizarUsuario(null, true))
    return () => {
      dejarDeEscuchar()
      consulta.current?.controlador.abort()
      consulta.current = null
    }
  }, [actualizarUsuario, verificarSesion])

  async function cerrarSesion() {
    try {
      await enviarPeticion('/api/auth/logout', { method: 'POST' }, 'No se pudo cerrar la sesión. Inténtalo de nuevo.')
    } catch (error) {
      if (error.status !== 401) throw error
    }

    actualizarUsuario(null)
    try {
      await obtenerTokenCsrf()
      return true
    } catch {
      return false
    }
  }

  return (
    <AuthContext.Provider value={{
      ...sesion,
      autenticado: Boolean(sesion.usuario),
      esAdministrador: sesion.usuario?.role === 'ADMIN',
      actualizarUsuario,
      verificarSesion,
      cerrarSesion,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
