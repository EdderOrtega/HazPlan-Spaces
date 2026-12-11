import { Link } from 'react-router-dom'
import CategoryImage from '../components/CategoryImage.jsx'
import { useCategorias } from '../components/useCategorias.js'
import './AdminCategories.css'

function AdminCategories() {
  const { estado, categorias } = useCategorias()

  return (
    <>
      <div className="encabezado-categorias-admin">
        <h1 id="titulo-administracion">Categorías</h1>
        <Link className="agregar-categoria" to="/administracion/categorias/agregar">Agregar categoría</Link>
      </div>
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
