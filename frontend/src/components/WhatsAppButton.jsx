import './WhatsAppButton.css'

const numero = import.meta.env.VITE_WHATSAPP_NUMBER ?? ''
const numeroValido = /^[1-9][0-9]{7,14}$/.test(numero)

function WhatsAppButton({ nombreEspacio }) {
  const asunto = nombreEspacio || 'los espacios disponibles'
  const mensaje = 'Hola, me gustaría obtener más información sobre ' + asunto + ' en HazPlan Spaces.'
  const icono = (
    <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
      <path d="M4 28l1.8-6.4a12 12 0 1 1 4.7 4.6L4 28Z"
        fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
      <path fill="currentColor" d="M12.4 9.2c-.3-.6-.6-.7-1.1-.7h-.7c-.5 0-.9.3-1.2.7-1 1-1.5 2.2-1.3 3.7.4 3.7 5.4 9.1 10.2 10.3 1.8.5 3.7 0 4.8-1.3.5-.6.7-1.5.6-2.1-.1-.4-.4-.5-.8-.7l-3.2-1.5c-.5-.2-.8-.1-1.1.3l-1.3 1.6c-.3.3-.5.3-.9.1a12 12 0 0 1-5-4.6c-.2-.4-.1-.6.2-.9l1.1-1.4c.2-.3.3-.6.1-1Z" />
    </svg>
  )

  if (!numeroValido) {
    return (
      <button type="button" className="contacto-whatsapp" aria-label="Contactar por WhatsApp"
        onClick={() => window.alert('El contacto por WhatsApp todavía no está disponible.')}>
        {icono}
      </button>
    )
  }

  return (
    <a className="contacto-whatsapp" aria-label="Contactar por WhatsApp"
      href={'https://wa.me/' + numero + '?text=' + encodeURIComponent(mensaje)}
      target="_blank" rel="noopener noreferrer">
      {icono}
    </a>
  )
}

export default WhatsAppButton
