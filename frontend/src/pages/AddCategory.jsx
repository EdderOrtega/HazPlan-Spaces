import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { enviarPeticion } from '../services/api.js'
import { obtenerErrorFotografia } from './formularioEspacio.js'
import './AddSpace.css'
import './AddCategory.css'

function AddCategory() {
  const [titulo, setTitulo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [archivo, setArchivo] = useState(null)
  const [vista, setVista] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [errores, setErrores] = useState({})
  const [mensaje, setMensaje] = useState(null)
  const envioEnCurso = useRef(false)

  useEffect(() => {
    if (!archivo) return
    const url = URL.createObjectURL(archivo)
    setVista({ archivo, url })
    return () => URL.revokeObjectURL(url)
  }, [archivo])

  function seleccionarImagen(evento) {
    const seleccion = evento.target.files[0]
    if (!seleccion) return
    const error = obtenerErrorFotografia(seleccion)
    setVista(null)
    setArchivo(error ? null : seleccion)
    setErrores(anteriores => ({ ...anteriores, archivo: error }))
    setMensaje(null)
    evento.target.value = ''
  }

  async function guardarCategoria(evento) {
    evento.preventDefault()
    if (envioEnCurso.current) return
    setMensaje(null)

    const erroresCampos = {}
    if (!titulo.trim()) erroresCampos.titulo = 'Escribe el título de la categoría.'
    else if (Array.from(titulo.trim()).length > 100) erroresCampos.titulo = 'El título admite hasta 100 caracteres.'
    if (!descripcion.trim()) erroresCampos.descripcion = 'Escribe una descripción.'
    if (!archivo) erroresCampos.archivo = errores.archivo || 'Selecciona una imagen representativa.'
    setErrores(erroresCampos)
    if (Object.keys(erroresCampos).length) return

    envioEnCurso.current = true
    setGuardando(true)
    try {
      const datos = new FormData()
      datos.append('title', titulo.trim())
      datos.append('description', descripcion.trim())
      datos.append('file', archivo)
      await enviarPeticion('/api/categories', { method: 'POST', body: datos }, 'No se pudo registrar la categoría.')
      setTitulo('')
      setDescripcion('')
      setArchivo(null)
      setVista(null)
      setMensaje({ error: false, texto: 'La categoría se registró correctamente.' })
    } catch (error) {
      setMensaje({ error: true, texto: error.status === 413 ? 'La imagen no puede superar los 5 MB.' : error.message })
    } finally {
      envioEnCurso.current = false
      setGuardando(false)
    }
  }

  return (
    <>
      <h1 id="titulo-administracion">Agregar categoría</h1>
      <form className="formulario-espacio" onSubmit={guardarCategoria} noValidate>
        <fieldset className="campos-categoria" disabled={guardando}>
          <div className="campo-espacio">
            <label htmlFor="categoria-titulo">Título</label>
            <input id="categoria-titulo" required value={titulo} aria-invalid={Boolean(errores.titulo)}
              aria-describedby={errores.titulo ? 'error-categoria-titulo' : undefined}
              onChange={evento => { setTitulo(evento.target.value); setErrores(anterior => ({ ...anterior, titulo: null })) }} />
            {errores.titulo && <p className="error-espacio" id="error-categoria-titulo" role="alert">{errores.titulo}</p>}
          </div>
          <div className="campo-espacio">
            <label htmlFor="categoria-descripcion">Descripción</label>
            <textarea id="categoria-descripcion" required rows={4} value={descripcion} aria-invalid={Boolean(errores.descripcion)}
              aria-describedby={errores.descripcion ? 'error-categoria-descripcion' : undefined}
              onChange={evento => { setDescripcion(evento.target.value); setErrores(anterior => ({ ...anterior, descripcion: null })) }} />
            {errores.descripcion && <p className="error-espacio" id="error-categoria-descripcion" role="alert">{errores.descripcion}</p>}
          </div>
          <div className="campo-espacio">
            <label htmlFor="categoria-imagen">Imagen representativa</label>
            <input id="categoria-imagen" type="file" required accept="image/jpeg,image/png" onChange={seleccionarImagen}
              aria-invalid={Boolean(errores.archivo)} aria-describedby={errores.archivo ? 'error-categoria-imagen' : 'ayuda-categoria-imagen'} />
            <p className="ayuda-espacio" id="ayuda-categoria-imagen">JPEG o PNG, hasta 5 MB.</p>
            {errores.archivo && <p className="error-espacio" id="error-categoria-imagen" role="alert">{errores.archivo}</p>}
            {archivo && vista?.archivo === archivo && (
              <figure className="vista-categoria">
                <img src={vista.url} alt="Vista previa de la imagen representativa" />
                <figcaption>{archivo.name}</figcaption>
              </figure>
            )}
          </div>
        </fieldset>
        {mensaje && <p className="estado-espacio" role={mensaje.error ? 'alert' : 'status'}>{mensaje.texto}</p>}
        <div className="acciones-espacio acciones-categoria">
          {!guardando && <Link to="/administracion/categorias">{mensaje && !mensaje.error ? 'Volver al listado' : 'Cancelar'}</Link>}
          <button type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar categoría'}</button>
        </div>
      </form>
    </>
  )
}

export default AddCategory
