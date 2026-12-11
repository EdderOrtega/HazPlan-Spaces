import { Link } from 'react-router-dom'
import { useCategorias } from './useCategorias.js'

function CategorySelect({ id, valor, categoriaActual, bloqueado, onChange }) {
  const { estado, categorias } = useCategorias()
  const actualEnLista = categorias.some(categoria => String(categoria.id) === valor)

  return (
    <div className="campo-espacio">
      <label htmlFor={id}>Categoría</label>
      <select id={id} name="categoria" value={valor} onChange={onChange} disabled={bloqueado || estado !== 'listo'}
        aria-describedby={id + '-ayuda'}>
        <option value="">Sin categoría</option>
        {valor && categoriaActual && !actualEnLista && (
          <option value={valor}>{categoriaActual.title}</option>
        )}
        {categorias.map(categoria => (
          <option key={categoria.id} value={categoria.id}>{categoria.title}</option>
        ))}
      </select>
      <div id={id + '-ayuda'} className="ayuda-espacio">
        {estado === 'cargando' && 'Cargando categorías…'}
        {estado === 'error' && <span role="alert">No se pudieron cargar las categorías.</span>}
        {estado === 'listo' && categorias.length === 0 && (
          <>Aún no hay categorías. <Link to="/administracion/categorias">Administrar categorías</Link></>
        )}
      </div>
    </div>
  )
}

export default CategorySelect
