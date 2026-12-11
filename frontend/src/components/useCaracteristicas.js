import { useEffect, useState } from 'react'
import { enviarPeticion } from '../services/api.js'

export const API_CARACTERISTICAS = '/api/features'
const ERROR_CATALOGO = 'No se pudieron cargar las características.'

export function useCaracteristicas() {
  const [estado, setEstado] = useState('cargando')
  const [caracteristicas, setCaracteristicas] = useState([])
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    const controlador = new AbortController()

    async function cargarCatalogo() {
      try {
        const respuesta = await enviarPeticion(API_CARACTERISTICAS, { signal: controlador.signal }, ERROR_CATALOGO)
        const datos = await respuesta.json()
        if (!Array.isArray(datos)) throw new Error(ERROR_CATALOGO)
        if (!controlador.signal.aborted) {
          setCaracteristicas(datos)
          setEstado('listo')
        }
      } catch {
        if (!controlador.signal.aborted) setEstado('error')
      }
    }

    cargarCatalogo()
    return () => controlador.abort()
  }, [intento])

  function reintentar() {
    setEstado('cargando')
    setIntento(anterior => anterior + 1)
  }

  return { estado, caracteristicas, setCaracteristicas, reintentar }
}
