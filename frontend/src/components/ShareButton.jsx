import { useRef, useState } from 'react'
import ShareModal from './ShareModal.jsx'
import './ShareButton.css'

function ShareButton({ espacio, foto, precio }) {
  const [abierto, setAbierto] = useState(false)
  const boton = useRef(null)

  return (
    <>
      <button type="button" className="boton-compartir" ref={boton} aria-haspopup="dialog"
        onClick={() => setAbierto(true)}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2" aria-hidden="true">
          <circle cx="5" cy="12" r="3" />
          <circle cx="18" cy="5" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="M7.6 10.6l7.8-4.2M7.6 13.4l7.8 4.2" />
        </svg>
        Compartir
      </button>
      {abierto && <ShareModal espacio={espacio} foto={foto} precio={precio}
        alCerrar={() => setAbierto(false)} botonOrigen={boton} />}
    </>
  )
}

export default ShareButton
