import { Link } from 'react-router-dom'
import './Admin.css'

function Admin({ titulo }) {
  return (
    <main className="pagina-administracion">
      <p className="aviso-administracion-movil">
        El panel de administración no está disponible en dispositivos móviles
      </p>

      <div className="administracion-escritorio">
        {titulo ? (
          <h1>{titulo}</h1>
        ) : (
          <div className="panel-administracion">
            <nav className="menu-administracion" aria-label="Menú de administración">
              <Link to="/administracion" aria-current="page">Inicio del panel</Link>
              <Link to="/administracion/agregar">Agregar espacio</Link>
              <Link to="/administracion/espacios">Lista de espacios</Link>
              <Link to="/" className="regresar-al-inicio">Regresar a la página principal</Link>
            </nav>

            <section className="contenido-administracion" aria-labelledby="titulo-administracion">
              <h1 id="titulo-administracion">Panel de administración</h1>
              <p>Accede a las secciones para registrar y consultar espacios de HazPlan Spaces.</p>

              <div className="tarjetas-administracion">
                <Link to="/administracion/agregar" className="tarjeta-administracion tarjeta-administracion-principal">
                  <h2>Agregar espacio</h2>
                  <p>Abre la página de registro de espacios.</p>
                </Link>
                <Link to="/administracion/espacios" className="tarjeta-administracion">
                  <h2>Lista de espacios</h2>
                  <p>Abre la página del listado de espacios.</p>
                </Link>
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  )
}

export default Admin
