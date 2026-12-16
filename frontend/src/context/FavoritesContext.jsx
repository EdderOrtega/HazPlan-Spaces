import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState } from 'react'
import { enviarPeticion } from '../services/api.js'
import { useAuth } from './AuthContext.jsx'

const FavoritesContext = createContext(null)

export function FavoritesProvider({ children }) {
  const { usuario, cargando } = useAuth()
  const cuenta = cargando ? null : usuario?.id
  const [ids, setIds] = useState(null)
  const [pendientes, setPendientes] = useState(new Set())
  const [errorConsulta, setErrorConsulta] = useState('')
  const [aviso, setAviso] = useState('')
  const sesion = useRef(null)

  const sincronizar = useCallback(nuevosIds => {
    setIds(new Set(nuevosIds))
    setErrorConsulta('')
  }, [])

  const actualizar = useCallback(async () => {
    const actual = sesion.current
    if (!actual || actual.consultando || actual.pendientes.size) return
    actual.consultando = true
    setErrorConsulta('')
    const { signal } = actual.controlador
    try {
      const respuesta = await enviarPeticion('/api/favorites/ids', { signal, cache: 'no-store' })
      const datos = await respuesta.json()
      if (!Array.isArray(datos) || datos.some(id => !Number.isSafeInteger(id) || id <= 0)) throw new Error()
      if (!signal.aborted) sincronizar(datos)
    } catch {
      if (!signal.aborted) setErrorConsulta('No pudimos consultar tus favoritos.')
    } finally {
      actual.consultando = false
    }
  }, [sincronizar])

  // Reinicia la cuenta antes de pintar sus corazones, sin desmontar el catálogo ni el detalle.
  useLayoutEffect(() => {
    setIds(null)
    setPendientes(new Set())
    setAviso('')
    setErrorConsulta('')
    if (!cuenta) return

    const controlador = new AbortController()
    sesion.current = { controlador, pendientes: new Set(), consultando: false }
    actualizar()
    return () => {
      controlador.abort()
      sesion.current = null
    }
  }, [cuenta, actualizar])

  const descartar = useCallback(id => {
    setIds(anteriores => {
      if (!anteriores?.has(id)) return anteriores
      const nuevos = new Set(anteriores)
      nuevos.delete(id)
      return nuevos
    })
  }, [])

  async function cambiar(espacio, guardar) {
    const actual = sesion.current
    const { id } = espacio
    if (!actual || !ids || actual.consultando || actual.pendientes.has(id) || ids.has(id) === guardar) return

    const { signal } = actual.controlador
    actual.pendientes.add(id)
    setPendientes(new Set(actual.pendientes))
    setAviso('')
    try {
      const respuesta = await enviarPeticion('/api/favorites/' + id, {
        method: guardar ? 'PUT' : 'DELETE',
        signal,
      })
      if (signal.aborted) return
      if (respuesta.status !== 204) throw new Error()
      if (guardar) setIds(anteriores => new Set(anteriores).add(id))
      else descartar(id)
    } catch (error) {
      if (signal.aborted || error.status === 401) return
      if (error.status === 404) {
        descartar(id)
        setAviso('El espacio «' + espacio.name + '» ya no está disponible.')
      } else {
        const motivo = error.tipo === 'conexion' ? 'Comprueba tu conexión.' : 'Inténtalo de nuevo.'
        setAviso('No se pudo actualizar «' + espacio.name + '» en tus favoritos. ' + motivo)
      }
    } finally {
      actual.pendientes.delete(id)
      if (!signal.aborted) setPendientes(new Set(actual.pendientes))
    }
  }

  return (
    <FavoritesContext.Provider value={{
      ids,
      cantidad: ids?.size,
      cargandoFavoritos: cargando || Boolean(cuenta && !ids && !errorConsulta),
      errorConsulta,
      aviso,
      cerrarAviso: () => setAviso(''),
      esFavorito: id => Boolean(ids?.has(id)),
      estaPendiente: id => pendientes.has(id),
      hayPendientes: pendientes.size > 0,
      agregar: espacio => cambiar(espacio, true),
      retirar: espacio => cambiar(espacio, false),
      actualizar,
      sincronizar,
      descartar,
    }}>
      {children}
    </FavoritesContext.Provider>
  )
}

export function useFavorites() {
  return useContext(FavoritesContext)
}
