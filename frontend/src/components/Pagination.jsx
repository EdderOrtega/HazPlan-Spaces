import './Pagination.css'

function Pagination({ paginaActual, totalPaginas, totalEspacios, desde, hasta, onCambiarPagina }) {
  const primera = paginaActual === 1
  const ultima = paginaActual === totalPaginas
  const rango = desde === hasta ? desde : desde + '–' + hasta

  return (
    <div className="paginacion">
      <p className="resumen-paginacion" role="status">
        Mostrando {rango} de {totalEspacios} {totalEspacios === 1 ? 'espacio' : 'espacios'}
      </p>

      {totalPaginas > 1 && (
        <nav className="controles-paginacion" aria-label="Paginación de espacios recomendados">
          <button type="button" disabled={primera} onClick={() => onCambiarPagina(1)}>
            Primera página
          </button>
          <button type="button" disabled={primera} onClick={() => onCambiarPagina(paginaActual - 1)}>
            Anterior
          </button>
          {Array.from({ length: totalPaginas }, (_, indice) => {
            const pagina = indice + 1
            const actual = pagina === paginaActual
            return (
              <button key={pagina} type="button" aria-label={'Página ' + pagina}
                aria-current={actual ? 'page' : undefined} disabled={actual}
                onClick={() => onCambiarPagina(pagina)}>
                {pagina}
              </button>
            )
          })}
          <button type="button" disabled={ultima} onClick={() => onCambiarPagina(paginaActual + 1)}>
            Siguiente
          </button>
        </nav>
      )}
    </div>
  )
}

export default Pagination
