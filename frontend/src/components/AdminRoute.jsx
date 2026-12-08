import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import '../pages/Admin.css'

const MENSAJES = {
  visitante: {
    titulo: 'Inicia sesión',
    descripcion: 'Necesitas iniciar sesión para acceder al panel de administración.',
  },
  denegado: {
    titulo: 'Acceso denegado',
    descripcion: 'El panel de administración está disponible solo para administradores.',
  },
  error: {
    titulo: 'No se pudo comprobar tu sesión',
    descripcion: 'Comprueba tu conexión y vuelve a abrir el panel.',
  },
}

function AdminRoute() {
  const { pathname } = useLocation()
  return <VerificarAcceso key={pathname} />
}

function VerificarAcceso() {
  const { autenticado, esAdministrador, cargando, error, verificarSesion } = useAuth()
  const [comprobando, setComprobando] = useState(true)

  useEffect(() => {
    let montado = true
    function verificar() {
      verificarSesion().then(() => {
        if (montado) setComprobando(false)
      })
    }

    verificar()
    window.addEventListener('focus', verificar)
    return () => {
      montado = false
      window.removeEventListener('focus', verificar)
    }
  }, [verificarSesion])

  let estado = 'cargando'
  if (!cargando && !comprobando) {
    if (error) estado = error.status === 403 ? 'denegado' : 'error'
    else if (!autenticado) estado = 'visitante'
    else estado = esAdministrador ? 'permitido' : 'denegado'
  }
  const mensaje = MENSAJES[estado]

  return (
    <main className="pagina-administracion">
      <p className="aviso-administracion-movil">
        El panel de administración no está disponible en dispositivos móviles
      </p>

      <div className="administracion-escritorio">
        {estado === 'cargando' && <p role="status">Comprobando sesión…</p>}
        {estado === 'permitido' && <Outlet />}
        {mensaje && (
          <section className="aviso-acceso-administracion" aria-labelledby="titulo-acceso-administracion">
            <h1 id="titulo-acceso-administracion">{mensaje.titulo}</h1>
            <p>{mensaje.descripcion}</p>
            <Link to="/">Regresar al inicio</Link>
          </section>
        )}
      </div>
    </main>
  )
}

export default AdminRoute
