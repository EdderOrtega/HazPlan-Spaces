import CategoryImage from './CategoryImage.jsx'
import { useCategorias } from './useCategorias.js'
import './Categories.css'

function Categories({ seleccionadas, onSeleccionar, onLimpiar }) {
  const { estado, categorias } = useCategorias()

  return (
    <section aria-labelledby="categories-title">
      <div className="encabezado-filtros-categoria">
        <h2 id="categories-title">Explora por categoría</h2>
        {seleccionadas.length > 0 && (
          <button type="button" className="limpiar-categorias" onClick={onLimpiar}>Limpiar filtros</button>
        )}
      </div>
      {estado === 'cargando' && <p className="estado-categorias" role="status">Cargando categorías…</p>}
      {estado === 'error' && <p className="estado-categorias" role="alert">No pudimos cargar las categorías.</p>}
      {estado === 'listo' && categorias.length === 0 && (
        <p className="estado-categorias">Todavía no hay categorías disponibles.</p>
      )}
      {categorias.length > 0 && (
        <ul className="categories-grid">
          {categorias.map(categoria => {
            const seleccionada = seleccionadas.includes(categoria.id)
            return (
              <li key={categoria.id}>
                <button type="button" className="category-card" aria-pressed={seleccionada}
                  onClick={() => onSeleccionar(categoria.id)}>
                  <CategoryImage categoria={categoria} />
                  <span className="titulo-tarjeta-categoria">
                    {categoria.title}
                    {seleccionada && <span className="marca-categoria" aria-hidden="true">✓</span>}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export default Categories
