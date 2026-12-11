import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import { enviarPeticion } from '../services/api.js'
import './AdminUsers.css'

const API_USUARIOS = '/api/users'
const ERROR_LISTADO = 'No se pudo cargar el listado de usuarios.'

function nombreCompleto(usuario) {
  return usuario.firstName + ' ' + usuario.lastName
}

function AdminUsers() {
  const { usuario: usuarioActual, verificarSesion } = useAuth()
  const [usuarios, setUsuarios] = useState(null)
  const [errorListado, setErrorListado] = useState('')
  const [seleccion, setSeleccion] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [mensaje, setMensaje] = useState(null)
  const confirmacion = useRef(null)
  const cambioEnCurso = useRef(false)

  useEffect(() => {
    const controlador = new AbortController()

    async function cargar() {
      try {
        const respuesta = await enviarPeticion(API_USUARIOS, { signal: controlador.signal, cache: 'no-store' }, ERROR_LISTADO)
        const datos = await respuesta.json()
        if (!Array.isArray(datos)) throw new Error(ERROR_LISTADO)
        if (!controlador.signal.aborted) setUsuarios(datos)
      } catch (error) {
        if (!controlador.signal.aborted) {
          setErrorListado(error.message)
          if (error.status === 403) verificarSesion()
        }
      }
    }

    cargar()
    return () => controlador.abort()
  }, [verificarSesion])

  function pedirConfirmacion(usuario) {
    setSeleccion(usuario)
    confirmacion.current.showModal()
  }

  async function confirmarCambio() {
    if (!seleccion || cambioEnCurso.current) return
    cambioEnCurso.current = true
    setEnviando(true)
    setMensaje(null)
    const role = seleccion.role === 'ADMIN' ? 'USER' : 'ADMIN'
    const nombre = nombreCompleto(seleccion)
    confirmacion.current.close()

    try {
      const respuesta = await enviarPeticion(API_USUARIOS + '/' + encodeURIComponent(seleccion.id) + '/role', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      }, 'No se pudo cambiar el rol. Inténtalo de nuevo.')
      const actualizado = await respuesta.json()
      setUsuarios(anteriores => anteriores.map(usuario => usuario.id === actualizado.id ? actualizado : usuario))
      const accion = role === 'ADMIN' ? 'Se otorgaron permisos de administrador a ' : 'Se retiraron los permisos de administrador a '
      setMensaje({ error: false, texto: accion + nombre + '.' })
    } catch (error) {
      setMensaje({ error: true, texto: error.message })
      if (error.status === 403) verificarSesion()
    } finally {
      cambioEnCurso.current = false
      setEnviando(false)
    }
  }

  const administradores = usuarios?.filter(usuario => usuario.role === 'ADMIN').length ?? 0
  const retiraPermisos = seleccion?.role === 'ADMIN'

  return (
    <>
      <h1 id="titulo-administracion">Usuarios</h1>
      {!usuarios && !errorListado && <p role="status">Cargando usuarios…</p>}
      {errorListado && <p className="mensaje-usuarios" role="alert">{errorListado}</p>}
      {usuarios && (
        <dl className="totales-usuarios">
          <div><dt>Total de usuarios</dt><dd>{usuarios.length}</dd></div>
          <div><dt>Administradores</dt><dd>{administradores}</dd></div>
          <div><dt>Usuarios normales</dt><dd>{usuarios.length - administradores}</dd></div>
        </dl>
      )}
      {mensaje && <p className="mensaje-usuarios" role={mensaje.error ? 'alert' : 'status'}>{mensaje.texto}</p>}
      {usuarios?.length === 0 && <p>Aún no hay usuarios registrados.</p>}
      {usuarios?.length > 0 && (
        <div className="contenedor-tabla-usuarios">
          <table className="tabla-usuarios" aria-labelledby="titulo-administracion">
            <thead>
              <tr>
                <th scope="col">ID</th><th scope="col">Nombre completo</th><th scope="col">Correo electrónico</th>
                <th scope="col">Rol</th><th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map(usuario => (
                <tr key={usuario.id}>
                  <td>{usuario.id}</td>
                  <th scope="row">{nombreCompleto(usuario)}</th>
                  <td>{usuario.email}</td>
                  <td><span className={'rol-usuario' + (usuario.role === 'ADMIN' ? ' rol-usuario-admin' : '')}>{usuario.role}</span></td>
                  <td>
                    {usuario.id === usuarioActual.id ? 'Tu cuenta' : (
                      <button type="button" className={'boton-rol' + (usuario.role === 'ADMIN' ? ' boton-retirar-rol' : '')}
                        disabled={enviando} onClick={() => pedirConfirmacion(usuario)}>
                        {usuario.role === 'ADMIN' ? 'Retirar permisos' : 'Otorgar permisos'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <dialog className="confirmacion-rol" ref={confirmacion}
        aria-labelledby="titulo-confirmar-rol" aria-describedby="detalle-confirmar-rol"
        onClose={() => setSeleccion(null)}>
        <h2 id="titulo-confirmar-rol">{retiraPermisos ? 'Retirar permisos' : 'Otorgar permisos'}</h2>
        <p id="detalle-confirmar-rol">
          {seleccion && (
            <>¿Quieres {retiraPermisos ? 'retirar' : 'otorgar'} permisos de administrador a <strong>{nombreCompleto(seleccion)}</strong>?</>
          )}
        </p>
        <div className="acciones-rol">
          <button type="button" className="boton-rol boton-cancelar-rol" autoFocus onClick={() => confirmacion.current.close()}>Cancelar</button>
          <button type="button" className={'boton-rol' + (retiraPermisos ? ' boton-retirar-rol' : '')}
            disabled={enviando} onClick={confirmarCambio}>Confirmar cambio</button>
        </div>
      </dialog>
    </>
  )
}

export default AdminUsers
