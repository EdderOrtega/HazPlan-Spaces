import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { enviarPeticion } from '../services/api.js'
import './AdminSpacePolicies.css'

function AdminSpacePolicies() {
  const { id } = useParams()
  const espacio = '/api/spaces/' + encodeURIComponent(id)
  const ruta = espacio + '/policies'
  const [nombre, setNombre] = useState('')
  const [politicas, setPoliticas] = useState(null)
  const [intento, setIntento] = useState(0)
  const [formulario, setFormulario] = useState(null)
  const [procesando, setProcesando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  useEffect(() => {
    const controlador = new AbortController()
    const { signal } = controlador
    async function cargar() {
      setError('')
      try {
        const [datos, lista] = await Promise.all([espacio, ruta].map(async url => {
          const respuesta = await enviarPeticion(url, { signal }, 'No se pudieron cargar los datos.')
          return respuesta.json()
        }))
        if (!signal.aborted) {
          setNombre(datos.name)
          setPoliticas(lista)
        }
      } catch (fallo) {
        if (!signal.aborted) setError(fallo.status === 404 ? 'Espacio no encontrado.' : fallo.message)
      }
    }
    cargar()
    return () => controlador.abort()
  }, [espacio, ruta, intento])

  function cambiarFormulario(datos) {
    setFormulario(datos)
    setError('')
    setMensaje('')
  }

  async function guardar(evento) {
    evento.preventDefault()
    const { id, title, description } = formulario
    const titulo = title.trim()
    const descripcion = description.trim()
    if (!titulo || !descripcion) {
      setError('Completa el título y la descripción.')
      return
    }
    if ([...titulo].length > 100 || [...descripcion].length > 2000) {
      setError('El título admite hasta 100 caracteres y la descripción hasta 2000.')
      return
    }

    setProcesando(true)
    setError('')
    try {
      const respuesta = await enviarPeticion(id ? ruta + '/' + id : ruta, {
        method: id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: titulo, description: descripcion }),
      }, 'No se pudo guardar la política.')
      const guardada = await respuesta.json()
      setPoliticas(lista => id ? lista.map(p => p.id === id ? guardada : p) : [...lista, guardada])
      setFormulario(null)
      setMensaje('Política guardada correctamente.')
    } catch (fallo) {
      setError(fallo.message)
    } finally {
      setProcesando(false)
    }
  }

  async function eliminar(politica) {
    if (!window.confirm('¿Eliminar la política «' + politica.title + '»?')) return
    setProcesando(true)
    setMensaje('')
    setError('')
    try {
      await enviarPeticion(ruta + '/' + politica.id, { method: 'DELETE' }, 'No se pudo eliminar la política.')
      setPoliticas(lista => lista.filter(p => p.id !== politica.id))
      setMensaje('Política eliminada correctamente.')
    } catch (fallo) {
      setError(fallo.message)
    } finally {
      setProcesando(false)
    }
  }

  return (
    <div className="admin-politicas">
      <Link to="/administracion/espacios">← Volver a la lista de espacios</Link>
      <h1 id="titulo-administracion">Administrar políticas</h1>
      {!politicas && !error && <p role="status">Cargando políticas…</p>}
      {!politicas && error && <button onClick={() => setIntento(intento + 1)}>Reintentar</button>}
      {politicas && (
        <>
          <h2>{nombre}</h2>
          <div className="acciones-politicas">
            <span>Políticas registradas: <strong>{politicas.length}</strong></span>
            {!formulario && <button disabled={procesando}
              onClick={() => cambiarFormulario({ title: '', description: '' })}>Agregar política</button>}
          </div>
        </>
      )}
      {formulario && (
        <form onSubmit={guardar}>
          <h3>{formulario.id ? 'Editar política' : 'Agregar política'}</h3>
          <label htmlFor="titulo-politica">Título</label>
          <input id="titulo-politica" autoFocus disabled={procesando} value={formulario.title}
            required aria-describedby="contador-titulo"
            onChange={e => setFormulario({ ...formulario, title: e.target.value })} />
          <small id="contador-titulo">{[...formulario.title].length} / 100</small>
          <label htmlFor="descripcion-politica">Descripción</label>
          <textarea id="descripcion-politica" rows="6" disabled={procesando} value={formulario.description}
            required aria-describedby="contador-descripcion"
            onChange={e => setFormulario({ ...formulario, description: e.target.value })} />
          <small id="contador-descripcion">{[...formulario.description].length} / 2000</small>
          <div className="acciones-politicas">
            <button disabled={procesando}>{procesando ? 'Guardando…' : 'Guardar'}</button>
            <button className="secundario" type="button" disabled={procesando}
              onClick={() => cambiarFormulario(null)}>Cancelar</button>
          </div>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      {mensaje && <p role="status">{mensaje}</p>}
      {politicas?.length === 0 && <p>Aún no hay políticas registradas.</p>}
      {politicas?.map(politica => (
        <article key={politica.id}>
          <h3>{politica.title}</h3>
          <p>{politica.description}</p>
          <div className="acciones-politicas">
            <button disabled={procesando || !!formulario}
              onClick={() => cambiarFormulario(politica)}>Editar</button>
            <button className="eliminar" disabled={procesando || !!formulario}
              onClick={() => eliminar(politica)}>Eliminar</button>
          </div>
        </article>
      ))}
    </div>
  )
}

export default AdminSpacePolicies
