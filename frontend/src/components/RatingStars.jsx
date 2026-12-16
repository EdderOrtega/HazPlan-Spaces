import './RatingStars.css'

const niveles = [1, 2, 3, 4, 5]

function RatingStars({ valor, alCambiar }) {
  if (alCambiar) {
    return (
      <fieldset className="selector-estrellas">
        <legend>Tu puntuación (obligatoria)</legend>
        {niveles.map(n => (
          <label key={n}>
            <input type="radio" name="puntuacion" required value={n} checked={valor === n}
              aria-label={n === 1 ? '1 estrella' : n + ' estrellas'} onChange={() => alCambiar(n)} />
            <span aria-hidden="true" className={n <= valor ? 'marcada' : ''}>★</span>
          </label>
        ))}
      </fieldset>
    )
  }

  return (
    <span className="estrellas" role="img" aria-label={valor.toFixed(1) + ' de 5 estrellas'}>
      {niveles.map(n => (
        <span key={n} aria-hidden="true">
          ★<span style={{ width: Math.min(1, Math.max(0, valor - n + 1)) * 100 + '%' }}>★</span>
        </span>
      ))}
    </span>
  )
}

export default RatingStars
