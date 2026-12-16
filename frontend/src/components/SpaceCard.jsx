import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import RatingStars from './RatingStars.jsx'
import FavoriteButton from './FavoriteButton.jsx'
import './SpaceCard.css'

const formatoPrecio = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  currencyDisplay: 'code',
})

function SpaceCard({ espacio, urlImagenes, rango, valoracion }) {
  const [foto, setFoto] = useState(null)

  useEffect(() => {
    const controlador = new AbortController()

    async function cargarFoto() {
      try {
        const respuesta = await fetch(urlImagenes, { signal: controlador.signal })
        if (!respuesta.ok) return

        const imagenes = await respuesta.json()
        const ruta = imagenes?.[0]?.imagePath
        const nombre = typeof ruta === 'string' ? ruta.split(/[\\/]/).pop() : ''
        if (nombre && nombre !== '.' && nombre !== '..' && !controlador.signal.aborted) {
          setFoto(urlImagenes + '/' + encodeURIComponent(nombre))
        }
      } catch {
        // Se conserva el marcador si no se puede consultar la fotografía.
      }
    }

    cargarFoto()
    return () => controlador.abort()
  }, [urlImagenes])

  return (
    <article className="tarjeta-espacio">
      <div className="marco-foto-espacio">
        {foto ? (
          <img className="foto-espacio" src={foto} alt={'Fotografía de ' + espacio.name}
            loading="lazy" onError={() => setFoto(null)} />
        ) : (
          <div className="foto-espacio foto-espacio-vacia">Sin fotografía</div>
        )}
        <FavoriteButton espacio={espacio} />
      </div>

      <div className="contenido-tarjeta-espacio">
        <h3>{espacio.name}</h3>
        {valoracion && (
          <div className="valoracion-tarjeta">
            {valoracion.totalReviews === 0 ? 'Sin valoraciones' : (
              <>
                <RatingStars valor={valoracion.averageRating} />
                <strong>{valoracion.averageRating.toFixed(1)}</strong>
                {valoracion.totalReviews === 1 ? '1 valoración' : valoracion.totalReviews + ' valoraciones'}
              </>
            )}
          </div>
        )}
        {espacio.category?.title && <span className="etiqueta-categoria-espacio">{espacio.category.title}</span>}
        <p className="ubicacion-tarjeta-espacio">{espacio.location}</p>
        <p className="descripcion-tarjeta-espacio">{espacio.description}</p>
        <div className="pie-tarjeta-espacio">
          <strong>{formatoPrecio.format(espacio.price)}</strong>
          <Link className="enlace-detalle-espacio" to={'/espacios/' + encodeURIComponent(espacio.id)}
            state={rango ? { rango } : null}>
            Ver detalles
          </Link>
        </div>
      </div>
    </article>
  )
}

export default SpaceCard
