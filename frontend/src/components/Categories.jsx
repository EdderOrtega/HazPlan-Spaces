import './Categories.css'

const categories = [
  { name: 'Pádel', image: 'padel.jpg', alt: 'Cancha de pádel con paredes de vidrio' },
  { name: 'Fútbol', image: 'futbol.jpg', alt: 'Cancha de fútbol vista desde arriba' },
  { name: 'Tenis', image: 'tenis.jpg', alt: 'Cancha de tenis con red' },
  { name: 'Quintas', image: 'quintas.jpg', alt: 'Jardín con alberca' },
  { name: 'Salones', image: 'salones.jpg', alt: 'Salón para eventos con mesas decoradas' },
  { name: 'Terrazas', image: 'terrazas.jpg', alt: 'Terraza al aire libre con zona para sentarse' },
]

function Categories() {
  return (
    <section aria-labelledby="categories-title">
      <h2 id="categories-title">Explora por categoría</h2>

      <ul className="categories-grid">
        {categories.map((category) => (
          <li className="category-card" key={category.name}>
            <img
              src={`${import.meta.env.BASE_URL}images/categories/${category.image}`}
              alt={category.alt}
              width="960"
              height="600"
              loading="lazy"
            />
            <p>{category.name}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default Categories
