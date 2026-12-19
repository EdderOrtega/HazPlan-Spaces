import { useEffect, useState } from 'react'
import { enviarPeticion } from '../services/api.js'
import './SpacePolicies.css'

function SpacePolicies({ espacioId, ocultarVacias = false }) {
  const [politicas, setPoliticas] = useState(null)
  const [error, setError] = useState('')
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    const controlador = new AbortController()
    const { signal } = controlador
    async function cargar() {
      setError('')
      setPoliticas(null)
      try {
        const respuesta = await enviarPeticion('/api/spaces/' + espacioId + '/policies', { signal })
        const lista = await respuesta.json()
        if (!signal.aborted) setPoliticas(lista)
      } catch {
        if (!signal.aborted) setError('No se pudieron cargar las políticas.')
      }
    }
    cargar()
    return () => controlador.abort()
  }, [espacioId, intento])

  if (ocultarVacias && politicas?.length === 0) return null

  return (
    <section className="politicas-uso" aria-labelledby="titulo-politicas">
      <h2 id="titulo-politicas">Políticas de uso</h2>
      {error ? (
        <p role="alert">{error} <button onClick={() => setIntento(intento + 1)}>Reintentar</button></p>
      ) : !politicas ? (
        <p role="status">Cargando políticas…</p>
      ) : politicas.length === 0 ? (
        <p>Todavía no se han especificado políticas de uso.</p>
      ) : (
        <div className="columnas-politicas">
          {politicas.map(politica => (
            <article key={politica.id}>
              <h3>{politica.title}</h3>
              <p>{politica.description}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

export default SpacePolicies
