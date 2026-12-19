import { useEffect, useRef, useState } from 'react'
import { rutaReserva } from '../components/disponibilidad.js'
import { Link, useLocation } from 'react-router-dom'
import { consultarUsuario, useAuth } from '../context/AuthContext.jsx'
import { enviarPeticion, obtenerTokenCsrf } from '../services/api.js'
import { tieneFormatoDeCorreo } from './validarCorreo.js'
import './Register.css'
import './Login.css'

const MENSAJE_INESPERADO = 'Ocurrió un error en el servidor. Inténtalo de nuevo.'

function mensajeDeError(error, validandoCredenciales = false) {
  if (error.tipo === 'conexion') return 'No se pudo conectar con el servidor. Inténtalo de nuevo.'
  if (error.status === 403 || error.tipo === 'csrf') return 'No se pudo validar la seguridad de la solicitud. Inténtalo de nuevo.'
  if (error.status === 401) {
    return validandoCredenciales
      ? 'El correo electrónico o la contraseña son incorrectos.'
      : 'No se pudo comprobar la sesión. Inténtalo de nuevo.'
  }
  if (error.status === 400 && validandoCredenciales) {
    return 'Revisa el correo electrónico y la contraseña e inténtalo de nuevo.'
  }
  return MENSAJE_INESPERADO
}

function Login() {
  const { state } = useLocation()
  const { actualizarUsuario, error } = useAuth()
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [mostrarContrasena, setMostrarContrasena] = useState(false)
  const [errores, setErrores] = useState({})
  const [errorEnvio, setErrorEnvio] = useState(() => error ? mensajeDeError(error) : '')
  const [enviando, setEnviando] = useState(false)
  const envioEnCurso = useRef(null)

  useEffect(() => () => envioEnCurso.current?.abort(), [])

  function cambiarCampo(campo, valor) {
    if (campo === 'correo') {
      setCorreo(valor)
    } else {
      setContrasena(valor)
    }
    setErrores(anteriores => ({ ...anteriores, [campo]: undefined }))
    setErrorEnvio('')
  }

  async function iniciarSesion(evento) {
    evento.preventDefault()
    if (envioEnCurso.current) return

    const email = correo.trim()
    const nuevosErrores = {}
    if (!email) {
      nuevosErrores.correo = 'Escribe tu correo electrónico.'
    } else if (!tieneFormatoDeCorreo(email)) {
      nuevosErrores.correo = 'Escribe un correo electrónico válido.'
    }
    if (/^\s*$/u.test(contrasena)) {
      nuevosErrores.contrasena = 'Escribe tu contraseña.'
    }
    setErrores(nuevosErrores)
    setErrorEnvio('')
    if (Object.keys(nuevosErrores).length) return

    const controlador = new AbortController()
    const { signal } = controlador
    envioEnCurso.current = controlador
    setEnviando(true)
    let validandoCredenciales = true

    try {
      await enviarPeticion('/api/auth/login', {
        method: 'POST',
        signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: contrasena }),
      })
      validandoCredenciales = false
      if (signal.aborted) return
      setContrasena('')
      setMostrarContrasena(false)
      await obtenerTokenCsrf({ signal })
      const usuario = await consultarUsuario(signal)
      if (!signal.aborted) actualizarUsuario(usuario)
    } catch (error) {
      if (!signal.aborted) setErrorEnvio(mensajeDeError(error, validandoCredenciales))
    } finally {
      envioEnCurso.current = null
      if (!signal.aborted) setEnviando(false)
    }
  }

  return (
    <main className="pagina-registro pagina-login">
      <section className="tarjeta-registro" aria-labelledby="titulo-login">
        <h1 id="titulo-login">Iniciar sesión</h1>
        {rutaReserva(state?.reserva) && <p role="status">Necesitas iniciar sesión para continuar con tu reservación.</p>}
        <form className="formulario-registro" onSubmit={iniciarSesion} noValidate>
          <div className="campo-registro">
            <label htmlFor="login-correo">Correo electrónico</label>
            <div className="entrada-registro">
              <input id="login-correo" name="email" type="email" autoComplete="username"
                value={correo} onChange={evento => cambiarCampo('correo', evento.target.value)}
                required disabled={enviando} aria-invalid={Boolean(errores.correo)}
                aria-describedby={errores.correo ? 'login-error-correo' : undefined} />
            </div>
            {errores.correo && <p id="login-error-correo" className="error-registro" role="alert">{errores.correo}</p>}
          </div>

          <div className="campo-registro">
            <label htmlFor="login-contrasena">Contraseña</label>
            <div className="entrada-registro">
              <input id="login-contrasena" name="password" type={mostrarContrasena ? 'text' : 'password'}
                autoComplete="current-password" value={contrasena}
                onChange={evento => cambiarCampo('contrasena', evento.target.value)}
                required disabled={enviando} aria-invalid={Boolean(errores.contrasena)}
                aria-describedby={errores.contrasena ? 'login-error-contrasena' : undefined} />
              <button type="button" className="visibilidad-registro" disabled={enviando}
                aria-controls="login-contrasena"
                aria-label={mostrarContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                onClick={() => setMostrarContrasena(anterior => !anterior)}>
                {mostrarContrasena ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
            {errores.contrasena && <p id="login-error-contrasena" className="error-registro" role="alert">{errores.contrasena}</p>}
          </div>

          {errorEnvio && <p className="error-registro error-envio-registro" role="alert">{errorEnvio}</p>}
          <button className="boton-registro" type="submit" disabled={enviando}>
            {enviando ? 'Iniciando sesión…' : 'Iniciar sesión'}
          </button>
        </form>
        <div className="enlaces-registro">
          <p>¿Aún no tienes una cuenta? <Link to="/registro" state={state}>Crear cuenta</Link></p>
          <Link to="/">Regresar al inicio</Link>
        </div>
      </section>
    </main>
  )
}

export default Login
