import './Header.css'

function Header() {
  return (
    <header className="site-header">
      <div className="header-content">
        <a className="header-brand" href="/">
          <span className="header-logo" aria-hidden="true">HP</span>
          <span className="header-brand-text">
            <span className="header-name">HazPlan Spaces</span>
            <span className="header-tagline">Encuentra el espacio para tu próximo plan.</span>
          </span>
        </a>

        <div className="header-actions">
          <button className="header-button header-button-outline" type="button" disabled>
            Crear cuenta
          </button>
          <button className="header-button header-button-filled" type="button" disabled>
            Iniciar sesión
          </button>
        </div>
      </div>
    </header>
  )
}

export default Header
