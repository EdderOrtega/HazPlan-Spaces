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

export function FotoEspacio({ urlImagenes, nombreEspacio }) {
  const [fotos, setFotos] = useState([])

  useEffect(() => {
    const controlador = new AbortController()

    async function cargarFoto() {
      try {
        const respuesta = await fetch(urlImagenes, { signal: controlador.signal })
        if (!respuesta.ok) return

        const imagenes = await respuesta.json()
        const fotos = []
        for (const imagen of imagenes) {
          const ruta = imagen?.imagePath
          const nombre = typeof ruta === 'string' ? ruta.split(/[\\/]/).pop() : ''
          if (nombre && nombre !== '.' && nombre !== '..') {
            fotos.push(urlImagenes + '/' + encodeURIComponent(nombre))
          }
        }
        if (!controlador.signal.aborted) setFotos(fotos)
      } catch {
        // Se conserva el marcador si no se puede consultar la fotografía.
      }
    }

    cargarFoto()
    return () => controlador.abort()
  }, [urlImagenes])

  return fotos.length ? (
    <img className="foto-espacio" src={fotos[0]} alt={'Fotografía de ' + nombreEspacio}
      loading="lazy" onError={() => setFotos(fotos.slice(1))} />
  ) : (
    <div className="foto-espacio foto-espacio-vacia">Sin fotografía</div>
  )
}

function SpaceCard({ espacio, urlImagenes, rango, valoracion }) {
  return (
    <article className="tarjeta-espacio">
      <div className="marco-foto-espacio">
        <FotoEspacio key={urlImagenes} urlImagenes={urlImagenes} nombreEspacio={espacio.name} />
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
