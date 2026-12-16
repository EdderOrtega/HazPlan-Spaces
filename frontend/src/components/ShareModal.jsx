import { useLayoutEffect, useRef, useState } from 'react'
import './ShareModal.css'

const plataformas = [
  { nombre: 'WhatsApp', color: '#087d47', icono: <path d="M4 20l1-4a9 9 0 1 1 3 3z M9 8q1 6 7 7l-2 1q-5-1-6-6z" /> },
  { nombre: 'Facebook', color: '#1664d9', icono: <path fill="currentColor" d="M13 22V13h3l.5-4H13V7q0-2 2-2h2V2h-3q-5 0-5 5v2H6v4h3v9z" /> },
  { nombre: 'X', color: '#222222', icono: <path d="M3 3h5l13 18h-5zM3 21l7-8M14 10l7-7" /> },
  { nombre: 'Instagram', color: '#be2369', icono: <>
    <rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17 7h.1" />
  </> },
  { nombre: 'Más aplicaciones', color: '#7c3aed', icono: <path strokeWidth="4" d="M5 12h.1M12 12h.1M19 12h.1" /> },
]

function destinoExterno(plataforma, mensaje, enlace, completo) {
  if (plataforma === 'Facebook') return 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(enlace)
  if (plataforma === 'WhatsApp') return 'https://wa.me/?text=' + encodeURIComponent(completo)
  if (plataforma === 'X') {
    return 'https://x.com/intent/tweet?text=' + encodeURIComponent(mensaje) + '&url=' + encodeURIComponent(enlace)
  }
  return null
}

const segmentador = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('es', { granularity: 'grapheme' })
  : null

function caracteres(texto) {
  if (!segmentador) return [...texto]
  return Array.from(segmentador.segment(texto), parte => parte.segment)
}

function longitudEnX(mensaje) {
  // El enlace ocupa 23 posiciones y se separa del mensaje con un espacio.
  let total = mensaje ? 24 : 23
  for (const letra of caracteres(mensaje.normalize('NFC'))) {
    if (/\p{Emoji_Presentation}|\uFE0F|\u20E3/u.test(letra)) {
      total += 2
      continue
    }
    total += /[\u0000-\u10ff\u2000-\u200d\u2010-\u201f\u2032-\u2037]/.test(letra) ? 1 : 2
  }
  return total
}

function ShareModal({ espacio, foto, precio, alCerrar, botonOrigen }) {
  const ventana = useRef(null)
  const resultado = useRef(null)
  const [mensaje, setMensaje] = useState('¡Mira este espacio que encontré en HazPlan Spaces! ' + espacio.name)
  const [plataforma, setPlataforma] = useState('WhatsApp')
  const [aviso, setAviso] = useState('')
  const [manual, setManual] = useState('')
  const [alternativa, setAlternativa] = useState(false)
  const [fotoFallida, setFotoFallida] = useState(false)

  const enlace = window.location.origin + '/espacios/' + encodeURIComponent(espacio.id)
  const local = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/.test(window.location.hostname)
  const texto = mensaje.includes(enlace) ? mensaje.replaceAll(enlace, '').trim() : mensaje
  const completo = texto ? texto + '\n' + enlace : enlace
  const datos = { title: espacio.name, text: texto, url: enlace }
  const destino = destinoExterno(plataforma, texto, enlace, completo)
  const nativo = !destino && !!navigator.share && (!navigator.canShare || navigator.canShare(datos))
  const longitud = longitudEnX(texto)
  const excedido = plataforma === 'X' && longitud > 280

  useLayoutEffect(() => {
    const dialogo = ventana.current
    const origen = botonOrigen.current
    const anterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogo.showModal()
    return () => {
      dialogo.close()
      document.body.style.overflow = anterior
      origen?.focus({ preventScroll: true })
    }
  }, [botonOrigen])

  useLayoutEffect(() => {
    if (manual) resultado.current?.focus()
    else if (aviso || alternativa) resultado.current?.scrollIntoView({ block: 'nearest' })
  }, [manual, aviso, alternativa])

  function limpiar() {
    setAviso('')
    setManual('')
    setAlternativa(false)
  }

  async function copiar(contenido, confirmacion) {
    limpiar()
    try {
      await navigator.clipboard.writeText(contenido)
      setAviso(confirmacion)
    } catch {
      setManual(contenido)
      setAviso('Selecciona el texto y cópialo manualmente.')
    }
  }

  async function compartir() {
    limpiar()
    if (destino) {
      setAlternativa(true)
      window.open(destino, '_blank', 'noopener,noreferrer')
      return
    }
    try {
      await navigator.share(datos)
    } catch (error) {
      if (error.name !== 'AbortError') setAviso('No se pudo abrir el menú. Puedes copiar el mensaje y el enlace.')
    }
  }

  function mantenerFoco(evento) {
    if (evento.key !== 'Tab') return
    const controles = ventana.current.querySelectorAll('button:enabled, a[href], input, textarea')
    const primero = controles[0]
    const ultimo = controles[controles.length - 1]
    if (evento.shiftKey && evento.target === primero) {
      evento.preventDefault()
      ultimo.focus()
    } else if (!evento.shiftKey && evento.target === ultimo) {
      evento.preventDefault()
      primero.focus()
    }
  }

  return (
    <dialog className="modal-compartir" ref={ventana} aria-labelledby="titulo-compartir"
      onKeyDown={mantenerFoco} onCancel={alCerrar}
      onClick={evento => { if (evento.target === evento.currentTarget) alCerrar() }}>
      <div className="contenido-compartir">
        <div className="cabecera-compartir">
          <h2 id="titulo-compartir">Compartir espacio</h2>
          <button aria-label="Cerrar" onClick={alCerrar}>×</button>
        </div>
        <div className="vista-compartir">
          {foto && !fotoFallida
            ? <img src={foto} alt={espacio.name} onError={() => setFotoFallida(true)} />
            : <span className="marcador-galeria">Fotografía no disponible</span>}
          <div>
            <h3>{espacio.name}</h3>
            <p>{espacio.location}</p>
            <p className="resumen-compartir">{espacio.description}</p>
            <strong>{precio}</strong>
          </div>
        </div>
        <div>
          <div className="cabecera-compartir">
            <label htmlFor="mensaje-compartir">Tu mensaje</label>
            <small id="contador-compartir">{caracteres(mensaje).length} / 280</small>
          </div>
          <textarea id="mensaje-compartir" rows="3" value={mensaje} aria-describedby="contador-compartir"
            onChange={evento => {
              limpiar()
              setMensaje(caracteres(evento.target.value).slice(0, 280).join(''))
            }} />
        </div>
        <div className="plataformas" role="group" aria-label="Plataforma">
          {plataformas.map(({ nombre, color, icono }) => (
            <button key={nombre} aria-pressed={plataforma === nombre}
              onClick={() => { limpiar(); setPlataforma(nombre) }}>
              <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke={color}
                color={color} strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">{icono}</svg>
              {nombre}
            </button>
          ))}
        </div>
        {plataforma === 'Facebook' && <p>Facebook recibe el enlace y decide la vista previa.
          {' '}<button className="copiar-texto" disabled={!texto}
            onClick={() => copiar(texto, 'Mensaje copiado.')}>Copiar mensaje</button> para pegarlo allí.</p>}
        {plataforma === 'X' && <p role="status">X incluye el enlace en el límite ({longitud} / 280).
          {excedido && ' Acorta el mensaje para continuar.'}</p>}
        {!destino && <p>{!nativo
          ? 'Este navegador no permite compartir directamente. Copia el mensaje y el enlace para pegarlos en la aplicación.'
          : plataforma === 'Instagram'
            ? 'Elige Instagram en el menú del dispositivo si aparece como destino compatible.'
            : 'Elige una aplicación en el menú del dispositivo.'}</p>}
        <div>
          <label htmlFor="enlace-compartir">Enlace directo</label>
          <div className="enlace-compartir">
            <input id="enlace-compartir" readOnly value={enlace} onFocus={e => e.target.select()} />
            <button onClick={() => copiar(enlace, 'Enlace copiado.')}>Copiar enlace</button>
          </div>
          {local && <small>Este enlace local solo funciona en este dispositivo.</small>}
        </div>
        <div className="acciones-compartir">
          <button onClick={() => copiar(completo, 'Mensaje y enlace copiados.')}>Copiar mensaje y enlace</button>
          {(destino || nativo) && <button className="confirmar-compartir" disabled={excedido} onClick={compartir}>
            {destino ? 'Compartir en ' + plataforma : 'Compartir con el dispositivo'}
          </button>}
        </div>
        {alternativa && <p ref={resultado}>¿No se abrió la ventana? <a href={destino} rel="noopener noreferrer">
          Abrir {plataforma} en esta pestaña</a></p>}
        {aviso && <p ref={manual ? null : resultado} role="status">{aviso}</p>}
        {manual && <textarea ref={resultado} readOnly aria-label="Texto para copiar" value={manual}
          onFocus={e => e.target.select()} onClick={e => e.target.select()} />}
      </div>
    </dialog>
  )
}

export default ShareModal
