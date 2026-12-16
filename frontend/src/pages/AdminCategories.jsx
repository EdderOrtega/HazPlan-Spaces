import { useRef, useState } from 'react'
import { enviarPeticion } from '../services/api.js'
import './ListSpaces.css'
import { Link } from 'react-router-dom'
import CategoryImage from '../components/CategoryImage.jsx'
import { useCategorias } from '../components/useCategorias.js'
import './AdminCategories.css'

function AdminCategories() {
  const { estado, categorias, retirarCategoria } = useCategorias()
  const confirmacion = useRef(null)
  const [seleccionada, setSeleccionada] = useState(null)
  const [eliminando, setEliminando] = useState(false)
  const [error, setError] = useState('')

  function confirmar(categoria) {
    setSeleccionada(categoria)
    setError('')
    confirmacion.current.showModal()
  }

  async function eliminarCategoria() {
    if (!seleccionada || eliminando) return
    setEliminando(true)
    setError('')
    try {
      const respuesta = await enviarPeticion('/api/categories/' + seleccionada.id, {
        method: 'DELETE',
      }, 'No se pudo eliminar la categoría. Inténtalo de nuevo.')
      if (respuesta.status !== 204) throw new Error('El servidor no confirmó la eliminación.')
      retirarCategoria(seleccionada.id)
      confirmacion.current?.close()
    } catch (fallo) {
      setError(fallo.message)
    } finally {
      setEliminando(false)
    }
  }

  return (
    <>
      <div className="encabezado-categorias-admin">
        <h1 id="titulo-administracion">Categorías</h1>
        <Link className="agregar-categoria" to="/administracion/categorias/agregar">Agregar categoría</Link>
      </div>
      <dialog ref={confirmacion} className="confirmacion-eliminar-espacio confirmar-categoria"
        aria-labelledby="titulo-eliminar-categoria" aria-describedby="aviso-eliminar-categoria"
        onCancel={evento => { if (eliminando) evento.preventDefault() }}
        onClose={() => setSeleccionada(null)}>
        <h2 id="titulo-eliminar-categoria">Eliminar categoría</h2>
        <p id="aviso-eliminar-categoria">
          <strong>{seleccionada?.title}</strong>
          Los espacios asociados conservarán sus datos, pero quedarán sin categoría.
        </p>
        {error && <p role="alert">{error}</p>}
        <div className="acciones-eliminar-espacio">
          <button type="button" className="boton-cancelar-eliminacion" autoFocus disabled={eliminando}
            onClick={() => confirmacion.current.close()}>Cancelar</button>
          <button type="button" className="boton-eliminar-espacio" disabled={eliminando}
            onClick={eliminarCategoria}>{eliminando ? 'Eliminando…' : 'Eliminar'}</button>
        </div>
      </dialog>
      {estado === 'cargando' && <p role="status">Cargando categorías…</p>}
      {estado === 'error' && <p role="alert">No se pudieron cargar las categorías. Comprueba tu conexión.</p>}
      {estado === 'listo' && (
        <>
          <p>Total de categorías: <strong>{categorias.length}</strong></p>
          {categorias.length === 0 && <p>Aún no hay categorías registradas.</p>}
          {categorias.length > 0 && (
            <ul className="lista-categorias-admin">
              {categorias.map(categoria => (
                <li key={categoria.id}>
                  <CategoryImage categoria={categoria} alt={'Imagen representativa de ' + categoria.title} />
                  <div>
                    <h2>{categoria.title}</h2>
                    <p>ID {categoria.id}</p>
                    <p>{categoria.description}</p>
                    <button type="button" className="boton-eliminar-espacio" disabled={eliminando}
                      aria-label={'Eliminar categoría ' + categoria.title} onClick={() => confirmar(categoria)}>
                      Eliminar
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  )
}

export default AdminCategories
