import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { enviarPeticion } from '../services/api.js'
import { formatearFecha } from './fechasBusqueda.js'
import RatingStars from './RatingStars.jsx'
import ReviewForm from './ReviewForm.jsx'
import './ReviewsSection.css'

function Resumen({ datos }) {
  const { totalReviews, averageRating, reviews } = datos
  if (!totalReviews) return <p>Sin valoraciones</p>

  return (
    <div className="resumen-valoraciones">
      <div className="promedio-valoraciones">
        <strong>{averageRating.toFixed(1)}</strong>
        <RatingStars valor={averageRating} />
        <span>{totalReviews === 1 ? '1 reseña' : totalReviews + ' reseñas'}</span>
      </div>
      <div className="distribucion-valoraciones">
        {[5, 4, 3, 2, 1].map(n => {
          const cantidad = reviews.filter(item => item.rating === n).length
          return (
            <label key={n}>
              {n === 1 ? '1 estrella' : n + ' estrellas'}
              <progress value={cantidad} max={totalReviews} />
              <span>{cantidad}</span>
            </label>
          )
        })}
      </div>
    </div>
  )
}

function ReviewsSection({ espacioId }) {
  const { usuario, cargando, expirada } = useAuth()
  const ruta = '/api/spaces/' + espacioId + '/reviews'
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [consulta, setConsulta] = useState(0)

  useEffect(() => {
    const controlador = new AbortController()
    const { signal } = controlador
    async function cargar() {
      setError('')
      try {
        const respuesta = await enviarPeticion(ruta, { signal, cache: 'no-store' })
        const resultado = await respuesta.json()
        if (!signal.aborted) setDatos(resultado)
      } catch (fallo) {
        if (!signal.aborted) setError(fallo.tipo === 'conexion'
          ? 'No se pudo conectar con el servidor para consultar las reseñas.'
          : 'El servidor no pudo entregar las reseñas.')
      }
    }
    cargar()
    return () => controlador.abort()
  }, [ruta, consulta])

  function alPublicar({ review, averageRating, totalReviews }) {
    if (datos && datos.reviews.length + 1 === totalReviews) {
      setDatos({ averageRating, totalReviews, reviews: [review, ...datos.reviews] })
    } else {
      setConsulta(actual => actual + 1)
    }
  }

  return (
    <section className="valoraciones" aria-labelledby="titulo-valoraciones">
      <h2 id="titulo-valoraciones">Valoraciones y reseñas</h2>
      {error ? (
        <div role="alert">{error} <button onClick={() => setConsulta(consulta + 1)}>Reintentar</button></div>
      ) : datos ? <Resumen datos={datos} /> : <p role="status">Cargando reseñas…</p>}

      {!cargando && (usuario ? (
        <ReviewForm key={usuario.id} ruta={ruta} alPublicar={alPublicar} />
      ) : (
        <p className="aviso-valoracion">
          {expirada && 'Tu sesión caducó. '}
          <Link to="/login" state={{ origen: '/espacios/' + espacioId }}>Inicia sesión</Link> para valorar este espacio.
        </p>
      ))}

      {datos?.reviews.map(item => (
        <article key={item.id} className="resena">
          <div>
            <h3>{item.authorName}</h3>
            <RatingStars valor={item.rating} />
            <time dateTime={item.createdAt}>{formatearFecha(item.createdAt.slice(0, 10))}</time>
          </div>
          {item.comment && <p>{item.comment}</p>}
        </article>
      ))}
    </section>
  )
}

export default ReviewsSection
