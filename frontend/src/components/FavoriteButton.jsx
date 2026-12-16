import { useId, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useFavorites } from '../context/FavoritesContext.jsx'
import './FavoriteButton.css'

export function IconoCorazon({ relleno = false }) {
  return (
    <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24"
      fill={relleno ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.5 4.8a5.5 5.5 0 0 0-7.8 0L12 5.5l-.7-.7a5.5 5.5 0 0 0-7.8 7.8L12 21l8.5-8.4a5.5 5.5 0 0 0 0-7.8Z" />
    </svg>
  )
}

function FavoriteButton({ espacio }) {
  const { autenticado } = useAuth()
  const { esFavorito, estaPendiente, agregar, retirar, cargandoFavoritos, errorConsulta } = useFavorites()
  const { pathname } = useLocation()
  const dialogo = useRef(null)
  const titulo = useId()
  const guardado = esFavorito(espacio.id)
  const pendiente = estaPendiente(espacio.id) || cargandoFavoritos
  const accion = guardado ? 'Retirar de favoritos' : 'Agregar a favoritos'

  function pulsar() {
    if (!autenticado) dialogo.current.showModal()
    else if (guardado) retirar(espacio)
    else agregar(espacio)
  }

  return (
    <>
      <button type="button" className="boton-favorito" onClick={pulsar}
        aria-label={(pendiente ? 'Actualizando favoritos' : accion) + ': ' + espacio.name}
        aria-pressed={guardado} aria-busy={pendiente} disabled={pendiente || Boolean(errorConsulta)}>
        {pendiente ? <span aria-hidden="true">•••</span> : <IconoCorazon relleno={guardado} />}
      </button>
      {!autenticado && (
        <dialog className="dialogo-favorito" ref={dialogo} aria-labelledby={titulo}>
          <h2 id={titulo}>Guarda tus espacios favoritos</h2>
          <p>Inicia sesión para guardar «{espacio.name}» y encontrarlo después en Mis favoritos.</p>
          <div>
            <button type="button" onClick={() => dialogo.current.close()}>Cancelar</button>
            <Link to="/login" state={{ origen: pathname }}>Iniciar sesión</Link>
          </div>
        </dialog>
      )}
    </>
  )
}

export default FavoriteButton
