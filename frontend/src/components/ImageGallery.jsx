import { useRef, useState } from 'react'
import './ImageGallery.css'

function ImageGallery({ fotos, nombre }) {
  const ventana = useRef(null)
  const [indice, setIndice] = useState(0)
  const [fallidas, setFallidas] = useState([])

  function abrir(posicion) {
    setIndice(posicion)
    ventana.current.showModal()
  }

  function cambiarFoto(paso) {
    setIndice(actual => (actual + paso + fotos.length) % fotos.length)
  }

  function manejarTecla(evento) {
    if (evento.key === 'ArrowLeft' || evento.key === 'ArrowRight') {
      evento.preventDefault()
      cambiarFoto(evento.key === 'ArrowLeft' ? -1 : 1)
    }
  }

  function mostrarFoto(url, posicion) {
    return fallidas.includes(url) ? (
      <span className="marcador-galeria">Fotografía no disponible</span>
    ) : (
      <img src={url} alt={'Fotografía ' + (posicion + 1) + ' de ' + nombre}
        onError={() => setFallidas(anteriores => [...anteriores, url])} />
    )
  }

  if (fotos.length === 0) {
    return <p className="marcador-galeria galeria-vacia">Este espacio aún no tiene fotografías.</p>
  }

  const visibles = fotos.slice(0, 5)

  return (
    <section className="galeria-espacio" aria-label="Fotografías del espacio">
      <div className="rejilla-galeria" data-cantidad={visibles.length}>
        {visibles.map((url, posicion) => (
          <button className="miniatura-galeria" type="button" key={url}
            aria-label={'Ampliar fotografía ' + (posicion + 1)}
            onClick={() => abrir(posicion)}>
            {mostrarFoto(url, posicion)}
          </button>
        ))}
      </div>
      {fotos.length > 1 && (
        <button className="ver-mas-galeria" type="button" onClick={() => abrir(0)}>Ver más</button>
      )}

      <dialog ref={ventana} className="ventana-galeria" aria-label="Galería ampliada" onKeyDown={manejarTecla}>
        <div className="cabecera-galeria">
          <span role="status">{indice + 1} de {fotos.length}</span>
          <button type="button" autoFocus onClick={() => ventana.current.close()}>Cerrar</button>
        </div>
        <div className="foto-ampliada">{mostrarFoto(fotos[indice], indice)}</div>
        {fotos.length > 1 && (
          <div className="navegacion-galeria">
            <button type="button" onClick={() => cambiarFoto(-1)}>Anterior</button>
            <button type="button" onClick={() => cambiarFoto(1)}>Siguiente</button>
          </div>
        )}
      </dialog>
    </section>
  )
}

export default ImageGallery
