import { useEffect, useState } from 'react'
import { enviarPeticion } from '../services/api.js'

export function useCategorias() {
  const [listado, setListado] = useState({ estado: 'cargando', categorias: [] })

  useEffect(() => {
    const controlador = new AbortController()

    async function cargar() {
      try {
        const respuesta = await enviarPeticion('/api/categories', { signal: controlador.signal })
        const categorias = await respuesta.json()
        if (!Array.isArray(categorias)) throw new Error()
        if (!controlador.signal.aborted) setListado({ estado: 'listo', categorias })
      } catch {
        if (!controlador.signal.aborted) setListado({ estado: 'error', categorias: [] })
      }
    }

    cargar()
    return () => controlador.abort()
  }, [])

  function retirarCategoria(id) {
    setListado(actual => ({
      ...actual,
      categorias: actual.categorias.filter(categoria => categoria.id !== id),
    }))
  }

  return { ...listado, retirarCategoria }
}
