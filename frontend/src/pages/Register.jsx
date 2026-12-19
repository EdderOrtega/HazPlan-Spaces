import { useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { enviarPeticion } from '../services/api.js'
import { tieneFormatoDeCorreo } from './validarCorreo.js'
import './Register.css'

const CAMPOS_INICIALES = { nombre: '', apellido: '', correo: '', contrasena: '', confirmacion: '' }
const CAMPOS = [
  { nombre: 'nombre', etiqueta: 'Nombre', autocompletar: 'given-name' },
  { nombre: 'apellido', etiqueta: 'Apellido', autocompletar: 'family-name' },
  { nombre: 'correo', etiqueta: 'Correo electrónico', tipo: 'email', autocompletar: 'email' },
  { nombre: 'contrasena', etiqueta: 'Contraseña', tipo: 'password', autocompletar: 'new-password' },
  { nombre: 'confirmacion', etiqueta: 'Confirmar contraseña', tipo: 'password', autocompletar: 'new-password' },
]


function validarCampos(campos) {
  const errores = {}
  const nombre = campos.nombre.trim()
  const apellido = campos.apellido.trim()
  const correo = campos.correo.trim()

  if (!nombre) {
    errores.nombre = 'Escribe tu nombre.'
  } else if (Array.from(nombre).length > 80) {
    errores.nombre = 'El nombre admite hasta 80 caracteres.'
  }
  if (!apellido) {
    errores.apellido = 'Escribe tu apellido.'
  } else if (Array.from(apellido).length > 80) {
    errores.apellido = 'El apellido admite hasta 80 caracteres.'
  }
  if (!correo) {
    errores.correo = 'Escribe tu correo electrónico.'
  } else if (Array.from(correo).length > 150) {
    errores.correo = 'El correo admite hasta 150 caracteres.'
  } else if (!tieneFormatoDeCorreo(correo)) {
    errores.correo = 'Escribe un correo electrónico válido.'
  }
  if (/^\s*$/u.test(campos.contrasena)) {
    errores.contrasena = 'Escribe una contraseña.'
  } else if (Array.from(campos.contrasena).length < 8) {
    errores.contrasena = 'La contraseña debe tener al menos ocho caracteres.'
  } else if (new TextEncoder().encode(campos.contrasena).length > 72) {
    errores.contrasena = 'La contraseña admite hasta 72 bytes en UTF-8.'
  }
  if (/^\s*$/u.test(campos.confirmacion)) {
    errores.confirmacion = 'Confirma tu contraseña.'
  } else if (campos.confirmacion !== campos.contrasena) {
    errores.confirmacion = 'Las contraseñas deben coincidir.'
  }

  return errores
}

function Register() {
  const { state } = useLocation()
  const [campos, setCampos] = useState(CAMPOS_INICIALES)
  const [errores, setErrores] = useState({})
  const [mostrarContrasenas, setMostrarContrasenas] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [registrado, setRegistrado] = useState(false)
  const [errorRegistro, setErrorRegistro] = useState('')
  const envioEnCurso = useRef(false)

  function cambiarCampo(evento) {
    const { name, value } = evento.target
    setCampos(anteriores => ({ ...anteriores, [name]: value }))
    setErrores(anteriores => ({
      ...anteriores,
      [name]: undefined,
      ...(name === 'contrasena' && { confirmacion: undefined }),
    }))
    setErrorRegistro('')
  }

  async function crearCuenta(evento) {
    evento.preventDefault()
    if (envioEnCurso.current) return

    setErrorRegistro('')
    const nuevosErrores = validarCampos(campos)
    setErrores(nuevosErrores)
    if (Object.keys(nuevosErrores).length) return

    envioEnCurso.current = true
    setEnviando(true)
    try {
      const respuesta = await enviarPeticion('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: campos.nombre.trim(),
          lastName: campos.apellido.trim(),
          email: campos.correo.trim(),
          password: campos.contrasena,
        }),
      }, 'No se pudo crear la cuenta. Inténtalo de nuevo.')
      if (respuesta.status !== 201) {
        throw new Error('No se pudo confirmar la creación de la cuenta.')
      }

      setCampos(CAMPOS_INICIALES)
      setMostrarContrasenas(false)
      setRegistrado(true)
    } catch (error) {
      setErrorRegistro(error.message)
    } finally {
      envioEnCurso.current = false
      setEnviando(false)
    }
  }

  return (
    <main className="pagina-registro">
      <section className="tarjeta-registro" aria-labelledby="titulo-registro">
        <h1 id="titulo-registro">{registrado ? 'Cuenta creada' : 'Crear cuenta'}</h1>
        {registrado ? (
          <div className="confirmacion-registro">
            <p role="status">Tu cuenta se creó correctamente.</p>
            <div className="acciones-confirmacion-registro">
              <Link className="boton-registro" to="/login" state={state}>Inicia sesión</Link>
              <Link to="/">Regresar al inicio</Link>
            </div>
          </div>
        ) : (
          <>
            <form className="formulario-registro" onSubmit={crearCuenta} noValidate>
              <div className="campos-registro">
                {CAMPOS.map(({ nombre, etiqueta, tipo = 'text', autocompletar }) => {
                  const id = 'registro-' + nombre
                  return (
                    <div className={'campo-registro' + (nombre === 'nombre' || nombre === 'apellido' ? ' campo-registro-corto' : '')}
                      key={nombre}>
                      <label htmlFor={id}>{etiqueta}</label>
                      <div className="entrada-registro">
                        <input id={id} name={nombre} type={tipo === 'password' && mostrarContrasenas ? 'text' : tipo}
                          autoComplete={autocompletar} value={campos[nombre]} onChange={cambiarCampo}
                          required disabled={enviando} aria-invalid={Boolean(errores[nombre])}
                          aria-describedby={errores[nombre] ? id + '-error' : undefined} />
                        {nombre === 'contrasena' && (
                          <button type="button" className="visibilidad-registro" disabled={enviando}
                            aria-controls="registro-contrasena registro-confirmacion"
                            aria-label={mostrarContrasenas ? 'Ocultar contraseñas' : 'Mostrar contraseñas'}
                            onClick={() => setMostrarContrasenas(anterior => !anterior)}>
                            {mostrarContrasenas ? 'Ocultar' : 'Mostrar'}
                          </button>
                        )}
                      </div>
                      {errores[nombre] && <p id={id + '-error'} className="error-registro" role="alert">{errores[nombre]}</p>}
                    </div>
                  )
                })}
              </div>
              {errorRegistro && <p className="error-registro error-envio-registro" role="alert">{errorRegistro}</p>}
              <button className="boton-registro" type="submit" disabled={enviando}>
                {enviando ? 'Creando cuenta…' : 'Crear cuenta'}
              </button>
            </form>
            <div className="enlaces-registro">
              <p>¿Ya tienes una cuenta? <Link to="/login" state={state}>Inicia sesión</Link></p>
              <Link to="/">Regresar al inicio</Link>
            </div>
          </>
        )}
      </section>
    </main>
  )
}

export default Register
