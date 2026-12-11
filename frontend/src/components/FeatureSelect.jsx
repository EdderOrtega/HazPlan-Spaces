import { Link } from 'react-router-dom'
import FeatureIcon from './FeatureIcon.jsx'
import { useCaracteristicas } from './useCaracteristicas.js'
import './FeatureSelect.css'

function FeatureSelect({ ids, iniciales = [], bloqueado, onChange }) {
  const { estado, caracteristicas, reintentar } = useCaracteristicas()
  const listo = estado === 'listo'
  const opciones = listo ? caracteristicas : iniciales
  const seleccion = opciones.filter(caracteristica => ids.includes(caracteristica.id)).map(({ id }) => id)

  function alternar(id) {
    onChange(seleccion.includes(id) ? seleccion.filter(actual => actual !== id) : [...seleccion, id])
  }

  return (
    <fieldset className="selector-caracteristicas" disabled={bloqueado}>
      <legend>Características</legend>
      <div className="resumen-selector-caracteristicas">
        <p role="status">Seleccionadas: <strong>{seleccion.length}</strong></p>
        {listo && seleccion.length > 0 && (
          <button type="button" onClick={() => onChange([])}>Limpiar selección</button>
        )}
      </div>

      {estado === 'cargando' && <p role="status">Cargando características…</p>}
      {estado === 'error' && (
        <div className="estado-selector-caracteristicas">
          <p role="alert">No se pudieron cargar las características. Las asociaciones actuales se conservarán.</p>
          <button type="button" onClick={reintentar}>Reintentar carga de características</button>
        </div>
      )}
      {listo && opciones.length === 0 && (
        <p>Aún no hay características disponibles. <Link to="/administracion/caracteristicas">Administrar características</Link></p>
      )}
      {opciones.length > 0 && (
        <div className="opciones-selector-caracteristicas">
          {opciones.map(({ id, name, icon }) => (
            <label key={id} className="opcion-selector-caracteristicas">
              <input type="checkbox" checked={seleccion.includes(id)} disabled={!listo}
                onChange={() => alternar(id)} />
              <FeatureIcon icono={icon} />
              <span>{name}</span>
            </label>
          ))}
        </div>
      )}
    </fieldset>
  )
}

export default FeatureSelect
