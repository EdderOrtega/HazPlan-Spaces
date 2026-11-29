import './SearchBar.css'

function SearchBar() {
  function handleSubmit(event) {
    event.preventDefault()
  }

  return (
    <section className="search-section" aria-labelledby="search-title">
      <div className="search-content">
        <h1 id="search-title">Encuentra tu próximo espacio.</h1>
        <p>Reserva canchas, quintas y espacios para disfrutar tus mejores planes.</p>

        <form className="search-form" onSubmit={handleSubmit}>
          <label className="search-field">
            Ubicación
            <input type="text" name="ubicacion" placeholder="Ciudad, zona o lugar" />
          </label>
          <label className="search-field search-field-date">
            Fecha
            <input type="date" name="fecha" />
          </label>
          <button type="submit">Buscar</button>
        </form>
      </div>
    </section>
  )
}

export default SearchBar
