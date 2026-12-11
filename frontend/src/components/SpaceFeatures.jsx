import FeatureIcon from './FeatureIcon.jsx'
import './SpaceFeatures.css'

function SpaceFeatures({ caracteristicas = [] }) {
  return (
    <section className="caracteristicas-detalle" aria-labelledby="titulo-caracteristicas-espacio">
      <h2 id="titulo-caracteristicas-espacio">Características</h2>
      {caracteristicas.length ? (
        <ul className="cuadricula-caracteristicas-detalle">
          {caracteristicas.map(({ id, name, icon }) => (
            <li key={id}>
              <FeatureIcon icono={icon} />
              <span>{name}</span>
            </li>
          ))}
        </ul>
      ) : <p>Todavía no se han especificado características.</p>}
    </section>
  )
}

export default SpaceFeatures
