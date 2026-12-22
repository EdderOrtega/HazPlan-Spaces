import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useFavorites } from '../context/FavoritesContext.jsx'
import { IconoCorazon } from './FavoriteButton.jsx'
import './Header.css'

function inicial(nombre) {
  return Array.from(nombre?.trim() ?? '')[0]?.toLocaleUpperCase('es-MX') ?? ''
}

function Header() {
  const { usuario, cargando, esAdministrador, cerrarSesion, expirada } = useAuth()
  const { cantidad, errorConsulta, actualizar, aviso, cerrarAviso } = useFavorites()
  const { key, pathname, state } = useLocation()
  const regresoReserva = (pathname === '/login' || pathname === '/registro') && state?.reserva
    ? { reserva: state.reserva } : null
  const navegar = useNavigate()
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [cerrando, setCerrando] = useState(false)
  const [errorCierre, setErrorCierre] = useState('')
  const [avisoCierre, setAvisoCierre] = useState('')
  const menu = useRef(null)
  const boton = useRef(null)

  useEffect(() => {
    setMenuAbierto(false)
    setErrorCierre('')
  }, [key, usuario?.id])

  useEffect(() => {
    if (!menuAbierto) return

    function cerrarFuera(evento) {
      if (!menu.current?.contains(evento.target)) setMenuAbierto(false)
    }

    function cerrarConEscape(evento) {
      if (evento.key === 'Escape') {
        setMenuAbierto(false)
        boton.current?.focus()
      }
    }

    document.addEventListener('pointerdown', cerrarFuera)
    document.addEventListener('keydown', cerrarConEscape)
    return () => {
      document.removeEventListener('pointerdown', cerrarFuera)
      document.removeEventListener('keydown', cerrarConEscape)
    }
  }, [menuAbierto])

  async function salir() {
    if (cerrando) return
    setCerrando(true)
    setErrorCierre('')
    setAvisoCierre('')
    try {
      const renovado = await cerrarSesion()
      setMenuAbierto(false)
      if (!renovado) setAvisoCierre('La sesión terminó. No se pudo renovar el token de seguridad.')
      navegar('/', { replace: true })
    } catch (error) {
      setErrorCierre(error.message)
      setMenuAbierto(true)
    } finally {
      setCerrando(false)
    }
  }

  const nombreCompleto = usuario ? [usuario.firstName, usuario.lastName].filter(Boolean).join(' ') : ''

  return (
    <header className="site-header">
      <div className="header-content">
        <a className="header-brand" href="/">
          <span className="header-logo" aria-hidden="true">HP</span>
          <span className="header-brand-text">
            <span className="header-name">HazPlan Spaces</span>
            <span className="header-tagline">Encuentra el espacio para tu próximo plan.</span>
          </span>
        </a>

        {!cargando && (usuario ? (
          <div className="cuenta-header" ref={menu}>
            <button className="boton-cuenta-header" type="button" ref={boton}
              aria-label={'Cuenta de ' + nombreCompleto} aria-expanded={menuAbierto}
              aria-controls="menu-cuenta" onClick={() => setMenuAbierto(anterior => !anterior)}>
              <span className="avatar-header" aria-hidden="true">{inicial(usuario.firstName) + inicial(usuario.lastName)}</span>
              <span className="nombre-cuenta-header">{usuario.firstName}</span>
            </button>
            <div className="menu-cuenta-header" id="menu-cuenta" hidden={!menuAbierto}>
              <div className="datos-cuenta-header">
                <strong>{nombreCompleto}</strong>
                <span>{usuario.email}</span>
                {esAdministrador && <span className="rol-cuenta-header">Administrador</span>}
              </div>
              <Link className="enlace-favoritos" to="/favoritos" onClick={() => setMenuAbierto(false)}>
                <IconoCorazon />
                Mis favoritos
                {cantidad != null && <span>{cantidad}</span>}
              </Link>
              <Link to="/reservaciones" onClick={() => setMenuAbierto(false)}>Mis reservaciones</Link>
              {esAdministrador && (
                <Link to="/administracion" onClick={() => setMenuAbierto(false)}>Administración</Link>
              )}
              <button type="button" className="cerrar-sesion-header" disabled={cerrando} onClick={salir}>
                {cerrando ? 'Cerrando sesión…' : 'Cerrar sesión'}
              </button>
              {errorCierre && <p className="error-cierre-header" role="alert">{errorCierre}</p>}
            </div>
          </div>
        ) : (
          <div className="header-actions">
            <Link className="header-button header-button-outline" to="/registro" state={regresoReserva}>
              Crear cuenta
            </Link>
            <Link className="header-button header-button-filled" to="/login" state={regresoReserva}>
              Iniciar sesión
            </Link>
          </div>
        ))}
        {avisoCierre && !usuario && <p className="aviso-cierre-header" role="status">{avisoCierre}</p>}
        {expirada && (
          <p className="aviso-cuenta" role="alert">
            Tu sesión caducó.
            {pathname === '/login' ? ' Vuelve a iniciar sesión.' :
              <Link to="/login" state={{ origen: pathname }}>Inicia sesión de nuevo</Link>}
          </p>
        )}
        {usuario && (aviso || (errorConsulta && pathname !== '/favoritos')) && (
          <div className="aviso-cuenta" role="alert">
            {aviso || errorConsulta}
            {aviso ? <button type="button" onClick={cerrarAviso}>Cerrar</button>
              : <button type="button" onClick={actualizar}>Reintentar</button>}
          </div>
        )}
      </div>
    </header>
  )
}

export default Header
