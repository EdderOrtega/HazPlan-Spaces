import { useState } from 'react'
import { ORIGEN_API } from '../services/api.js'
import './Categories.css'

function CategoryImage({ categoria, alt = '' }) {
  const [fallida, setFallida] = useState(null)
  const url = ORIGEN_API + '/api/categories/' + encodeURIComponent(categoria.id) + '/image'

  if (!categoria.imagePath || fallida === url) {
    return <div className="imagen-categoria imagen-categoria-vacia">Sin imagen</div>
  }
  return (
    <img className="imagen-categoria" src={url} alt={alt} width="960" height="540"
      loading="lazy" onError={() => setFallida(url)} />
  )
}

export default CategoryImage
