import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import ImageGallery from '../components/ImageGallery.jsx'
import WhatsAppButton from '../components/WhatsAppButton.jsx'
import ShareButton from '../components/ShareButton.jsx'
import FavoriteButton from '../components/FavoriteButton.jsx'
import { useFavorites } from '../context/FavoritesContext.jsx'
import SpaceAvailability from '../components/SpaceAvailability.jsx'
import ReviewsSection from '../components/ReviewsSection.jsx'
import SpacePolicies from '../components/SpacePolicies.jsx'
import SpaceFeatures from '../components/SpaceFeatures.jsx'
import { ORIGEN_API } from '../services/api.js'
import './SpaceDetails.css'

const API_ESPACIOS = ORIGEN_API + '/api/spaces'
const formatoPrecio = new Intl.NumberFormat('es-MX', {
  style: 'currency', currency: 'MXN', currencyDisplay: 'code',
})

function SpaceDetails() {
  const { id } = useParams()
  const { key, state } = useLocation()
  return <DetalleEspacio key={key} id={id} rangoInicial={state?.rango} />
}

function DetalleEspacio({ id, rangoInicial }) {
  const { descartar } = useFavorites()
  const [detalle, setDetalle] = useState({ id: null, estado: 'cargando' })
  const [rango, setRango] = useState(null)

  useEffect(() => {
    const controlador = new AbortController()
    const opciones = { signal: controlador.signal }

    function mostrar(datos) {
      if (!opciones.signal.aborted) setDetalle({ id, ...datos })
    }

    async function cargarDetalle() {
      window.scrollTo(0, 0)
      if (!/^\d+$/.test(id)) {
        mostrar({ estado: 'no-encontrado' })
        return
      }

      const url = API_ESPACIOS + '/' + encodeURIComponent(id)
      let espacio
      try {
        const respuesta = await fetch(url, opciones)
        if (respuesta.status === 404) {
          if (!opciones.signal.aborted) descartar(Number(id))
          mostrar({ estado: 'no-encontrado' })
          return
        }
        if (!respuesta.ok) throw new Error()
        espacio = await respuesta.json()
      } catch {
        mostrar({ estado: 'error' })
        return
      }

      mostrar({ estado: 'listo', espacio, estadoFotos: 'cargando' })
      if (opciones.signal.aborted) return

      try {
        const respuesta = await fetch(url + '/images', opciones)
        if (!respuesta.ok) throw new Error()
        const imagenes = await respuesta.json()
        const fotos = imagenes.flatMap(imagen => {
          const ruta = imagen.imagePath
          const archivo = typeof ruta === 'string' ? ruta.split(/[\\/]/).pop() : ''
          return archivo && archivo !== '.' && archivo !== '..'
            ? [url + '/images/' + encodeURIComponent(archivo)]
            : []
        })
        mostrar({ estado: 'listo', espacio, estadoFotos: 'listo', fotos: [...new Set(fotos)] })
      } catch {
        mostrar({ estado: 'listo', espacio, estadoFotos: 'error' })
      }
    }

    cargarDetalle()
    return () => controlador.abort()
  }, [id, descartar])

  const estado = detalle.id === id ? detalle.estado : 'cargando'
  const espacio = estado === 'listo' ? detalle.espacio : null

  return (
    <main className="detalle-espacio">
      <header className="encabezado-detalle">
        <div>
          <div className="titulo-detalle">
            <h1>{espacio?.name ?? 'Detalle del espacio'}</h1>
            {espacio && <FavoriteButton espacio={espacio} />}
            {espacio && <ShareButton espacio={espacio} foto={detalle.fotos?.[0]}
              precio={formatoPrecio.format(espacio.price)} />}
          </div>
          {espacio && <p className="ubicacion-detalle">{espacio.location}</p>}
          {espacio?.category?.title && <span className="etiqueta-categoria-espacio">{espacio.category.title}</span>}
        </div>
        <Link to="/" className="volver-detalle">Volver al inicio</Link>
      </header>

      {estado === 'cargando' && <p className="estado-detalle" role="status">Cargando el espacio…</p>}
      {estado === 'no-encontrado' && <p className="estado-detalle" role="status">Espacio no encontrado.</p>}
      {estado === 'error' && <p className="estado-detalle" role="alert">No pudimos cargar el espacio. Inténtalo de nuevo.</p>}

      {espacio && (
        <>
          {detalle.estadoFotos === 'cargando' && <p className="estado-detalle" role="status">Cargando fotografías…</p>}
          {detalle.estadoFotos === 'error' && <p className="estado-detalle" role="alert">No pudimos cargar las fotografías.</p>}
          {detalle.estadoFotos === 'listo' && <ImageGallery key={id} fotos={detalle.fotos} nombre={espacio.name} />}

          <div className="informacion-detalle">
            <section aria-labelledby="titulo-descripcion-espacio">
              <h2 id="titulo-descripcion-espacio">Acerca de este espacio</h2>
              <p>{espacio.description}</p>
            </section>
            <div className="precio-detalle">
              <span>Precio</span>
              <strong>{formatoPrecio.format(espacio.price)}</strong>
            </div>
          </div>
          <SpaceFeatures caracteristicas={espacio.features} />
          <SpaceAvailability espacioId={espacio.id} precio={espacio.price} rangoInicial={rangoInicial}
            rango={rango} onSeleccionar={setRango} />
          <SpacePolicies key={espacio.id} espacioId={espacio.id} />
          <ReviewsSection key={'valoraciones-' + espacio.id} espacioId={espacio.id} />
        </>
      )}
      <WhatsAppButton nombreEspacio={espacio?.name} />
    </main>
  )
}

export default SpaceDetails
