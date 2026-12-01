import './Footer.css'

function PieDePagina() {
  const anioActual = new Date().getFullYear()

  return (
    <footer className="pie-pagina">
      <div className="pie-pagina-contenido">
        <div className="pie-pagina-marca">
          <span className="pie-pagina-logo" aria-hidden="true">HP</span>
          <strong>HazPlan Spaces</strong>
        </div>
        <p className="pie-pagina-derechos">© {anioActual} HazPlan Spaces</p>
      </div>
    </footer>
  )
}

export default PieDePagina
