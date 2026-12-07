import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import './ListSpaces.css'

const API_ESPACIOS = 'http://localhost:8080/api/spaces'

function ListSpaces() {
  const [listado, setListado] = useState({ estado: 'cargando', espacios: [] })
  const [seleccionado, setSeleccionado] = useState(null)
  const [eliminando, setEliminando] = useState(null)
  const [mensaje, setMensaje] = useState(null)
  const confirmacion = useRef(null)

  useEffect(() => {
    const controlador = new AbortController()

    async function cargarEspacios() {
      try {
        const respuesta = await fetch(API_ESPACIOS, { signal: controlador.signal })
        if (!respuesta.ok) throw new Error()
        const espacios = await respuesta.json()
        if (!Array.isArray(espacios)) throw new Error()
        if (!controlador.signal.aborted) setListado({ estado: 'listo', espacios })
      } catch {
        if (!controlador.signal.aborted) setListado({ estado: 'error', espacios: [] })
      }
    }

    cargarEspacios()
    return () => controlador.abort()
  }, [])

  function pedirConfirmacion(espacio) {
    setSeleccionado(espacio)
    confirmacion.current.showModal()
  }

  async function eliminarEspacio() {
    if (!seleccionado || eliminando !== null) return
    const { id, name } = seleccionado
    setEliminando(id)
    setMensaje(null)
    confirmacion.current.close()

    try {
      const respuesta = await fetch(API_ESPACIOS + '/' + encodeURIComponent(id), { method: 'DELETE' })
      if (!respuesta.ok) {
        const error = await respuesta.json().catch(() => null)
        setMensaje({ error: true, texto: error?.mensaje || 'No se pudo eliminar el espacio.' })
        return
      }

      setListado(anterior => ({
        ...anterior,
        espacios: anterior.espacios.filter(espacio => espacio.id !== id),
      }))
      setMensaje({ error: false, texto: 'Se eliminó «' + name + '».' })
    } catch {
      setMensaje({ error: true, texto: 'No se pudo conectar con el servidor. No se confirmó la eliminación.' })
    } finally {
      setEliminando(null)
    }
  }

  return (
    <>
      <h1 id="titulo-administracion">Lista de espacios</h1>
      {listado.estado === 'cargando' && <p role="status">Cargando espacios…</p>}
      {listado.estado === 'error' && (
        <p className="mensaje-listado" role="alert">No se pudieron cargar los espacios. Comprueba tu conexión e inténtalo de nuevo.</p>
      )}
      {listado.estado === 'listo' && (
        <p role="status">Total de espacios registrados: <strong>{listado.espacios.length}</strong></p>
      )}
      {mensaje && <p className="mensaje-listado" role={mensaje.error ? 'alert' : 'status'}>{mensaje.texto}</p>}
      {listado.estado === 'listo' && listado.espacios.length === 0 && <p>Aún no hay espacios registrados.</p>}

      {listado.espacios.length > 0 && (
        <div className="contenedor-tabla-espacios">
          <table className="tabla-espacios" aria-labelledby="titulo-administracion">
            <thead>
              <tr><th scope="col">ID</th><th scope="col">Nombre</th><th scope="col">Acciones</th></tr>
            </thead>
            <tbody>
              {listado.espacios.map(espacio => (
                <tr key={espacio.id}>
                  <td>{espacio.id}</td>
                  <th scope="row">{espacio.name}</th>
                  <td>
                    <div className="acciones-listado-espacios">
                      <Link className="boton-editar-espacio"
                        to={'/administracion/espacios/' + encodeURIComponent(espacio.id) + '/editar'}
                        aria-label={'Editar espacio: ' + espacio.name}>
                        Editar
                      </Link>
                      <button type="button" className="boton-eliminar-espacio" disabled={eliminando !== null}
                        aria-label={eliminando === espacio.id ? 'Eliminando ' + espacio.name : 'Eliminar espacio: ' + espacio.name}
                        onClick={() => pedirConfirmacion(espacio)}>
                        {eliminando === espacio.id ? 'Eliminando…' : 'Eliminar espacio'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <dialog ref={confirmacion} className="confirmacion-eliminar-espacio"
        aria-labelledby="titulo-confirmar-eliminacion" aria-describedby="aviso-eliminar-espacio"
        onClose={() => setSeleccionado(null)}>
        <h2 id="titulo-confirmar-eliminacion">Eliminar espacio</h2>
        <p id="aviso-eliminar-espacio">¿Quieres eliminar «{seleccionado?.name}»? También se eliminarán sus fotografías.</p>
        <div className="acciones-eliminar-espacio">
          <button type="button" className="boton-cancelar-eliminacion" autoFocus onClick={() => confirmacion.current.close()}>
            Cancelar
          </button>
          <button type="button" className="boton-eliminar-espacio" onClick={eliminarEspacio}>Confirmar eliminación</button>
        </div>
      </dialog>
    </>
  )
}

export default ListSpaces
