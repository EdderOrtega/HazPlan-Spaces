import { useRef, useState } from 'react'
import FeatureIcon, { ICONOS_CARACTERISTICAS } from '../components/FeatureIcon.jsx'
import { API_CARACTERISTICAS, useCaracteristicas } from '../components/useCaracteristicas.js'
import { enviarPeticion } from '../services/api.js'
import './AdminFeatures.css'

const FORMULARIO_VACIO = { id: null, nombre: '', icono: '' }

function FormularioCaracteristica({ datos, errores, guardando, mensajeError, onCambiar, onCancelar, onGuardar }) {
  return (
    <form className="formulario-caracteristica" onSubmit={onGuardar} noValidate>
      <h2>{datos.id === null ? 'Añadir característica' : 'Editar característica'}</h2>
      <fieldset disabled={guardando} className="campos-caracteristica">
        <div className="campo-nombre-caracteristica">
          <label htmlFor="nombre-caracteristica">Nombre</label>
          <input id="nombre-caracteristica" value={datos.nombre} required autoFocus
            aria-invalid={Boolean(errores.nombre)}
            aria-describedby={errores.nombre ? 'error-nombre-caracteristica' : 'ayuda-nombre-caracteristica'}
            onChange={evento => onCambiar('nombre', evento.target.value)} />
          {errores.nombre
            ? <p id="error-nombre-caracteristica" role="alert">{errores.nombre}</p>
            : <p id="ayuda-nombre-caracteristica">Hasta 100 caracteres.</p>}
        </div>

        <fieldset className="selector-iconos-caracteristica"
          aria-describedby={errores.icono ? 'error-icono-caracteristica' : undefined}>
          <legend>Ícono</legend>
          {errores.icono && <p id="error-icono-caracteristica" role="alert">{errores.icono}</p>}
          <div className="opciones-iconos-caracteristica">
            {Object.entries(ICONOS_CARACTERISTICAS).map(([id, { nombre }]) => (
              <label key={id} className="opcion-icono-caracteristica">
                <input type="radio" name="icono" value={id} checked={datos.icono === id}
                  onChange={() => onCambiar('icono', id)} />
                <FeatureIcon icono={id} />
                <span>{nombre}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="vista-previa-caracteristica" role="group" aria-label="Vista previa de la característica">
          <FeatureIcon icono={datos.icono} />
          <span>{datos.nombre.trim() || 'Nombre de la característica'}</span>
        </div>

        {mensajeError && <p className="mensaje-caracteristica" role="alert">{mensajeError}</p>}
        <div className="acciones-caracteristica">
          <button type="button" onClick={onCancelar}>Cancelar</button>
          <button type="submit" className="boton-caracteristica-principal">
            {guardando ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </fieldset>
    </form>
  )
}

function AdminFeatures() {
  const { estado, caracteristicas, setCaracteristicas, reintentar } = useCaracteristicas()
  const [edicion, setEdicion] = useState(null)
  const [errores, setErrores] = useState({})
  const [mensaje, setMensaje] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [seleccionada, setSeleccionada] = useState(null)
  const [eliminando, setEliminando] = useState(false)
  const confirmacion = useRef(null)
  const operacionEnCurso = useRef(false)
  const controlesBloqueados = guardando || eliminando || edicion !== null

  function abrirFormulario(caracteristica) {
    setErrores({})
    setMensaje(null)
    setEdicion(caracteristica
      ? { id: caracteristica.id, nombre: caracteristica.name, icono: caracteristica.icon }
      : FORMULARIO_VACIO)
  }

  function cambiarCampo(campo, valor) {
    setEdicion(anterior => ({ ...anterior, [campo]: valor }))
    setErrores(anteriores => ({ ...anteriores, [campo]: undefined }))
    setMensaje(null)
  }

  async function guardar(evento) {
    evento.preventDefault()
    if (operacionEnCurso.current) return

    const nombre = edicion.nombre.trim()
    const icono = edicion.icono
    const nuevosErrores = {}
    if (!nombre) nuevosErrores.nombre = 'El nombre es obligatorio.'
    else if ([...nombre].length > 100) nuevosErrores.nombre = 'El nombre no puede superar los 100 caracteres.'
    if (!Object.hasOwn(ICONOS_CARACTERISTICAS, icono)) nuevosErrores.icono = 'Selecciona un ícono disponible.'
    setErrores(nuevosErrores)
    setMensaje(null)
    if (Object.keys(nuevosErrores).length > 0) return

    const esNueva = edicion.id === null
    const ruta = esNueva ? API_CARACTERISTICAS : API_CARACTERISTICAS + '/' + encodeURIComponent(edicion.id)
    operacionEnCurso.current = true
    setGuardando(true)
    try {
      const respuesta = await enviarPeticion(ruta, {
        method: esNueva ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: nombre, icon: icono }),
      }, 'No se pudo guardar la característica.')
      const guardada = await respuesta.json()
      setCaracteristicas(anteriores => esNueva
        ? [...anteriores, guardada]
        : anteriores.map(caracteristica => caracteristica.id === guardada.id ? guardada : caracteristica))
      setEdicion(null)
      setMensaje({ texto: esNueva ? 'Característica registrada.' : 'Característica actualizada.' })
    } catch (error) {
      setMensaje({ error: true, texto: error.message })
    } finally {
      operacionEnCurso.current = false
      setGuardando(false)
    }
  }

  function pedirConfirmacion(caracteristica) {
    setSeleccionada(caracteristica)
    setMensaje(null)
    confirmacion.current.showModal()
  }

  async function eliminar() {
    if (!seleccionada || operacionEnCurso.current) return
    const { id, name } = seleccionada
    operacionEnCurso.current = true
    setEliminando(true)
    confirmacion.current.close()

    try {
      const respuesta = await enviarPeticion(API_CARACTERISTICAS + '/' + encodeURIComponent(id),
        { method: 'DELETE' }, 'No se pudo eliminar la característica.')
      if (respuesta.status !== 204) throw new Error('El servidor no confirmó la eliminación.')
      setCaracteristicas(anteriores => anteriores.filter(caracteristica => caracteristica.id !== id))
      setMensaje({ texto: 'Se eliminó «' + name + '».' })
    } catch (error) {
      setMensaje({ error: true, texto: error.message })
    } finally {
      operacionEnCurso.current = false
      setEliminando(false)
    }
  }

  return (
    <div className="administrar-caracteristicas">
      <div className="encabezado-administrar-caracteristicas">
        <h1 id="titulo-administracion">Características</h1>
        <button type="button" className="boton-caracteristica-principal"
          disabled={estado !== 'listo' || controlesBloqueados} onClick={() => abrirFormulario()}>
          Añadir nueva
        </button>
      </div>

      {estado === 'cargando' && <p role="status">Cargando características…</p>}
      {estado === 'error' && (
        <div className="estado-listado-caracteristicas">
          <p role="alert">No se pudieron cargar las características. Comprueba tu conexión.</p>
          <button type="button" onClick={reintentar}>Reintentar</button>
        </div>
      )}
      {estado === 'listo' && (
        <p role="status">Total de características: <strong>{caracteristicas.length}</strong></p>
      )}
      {estado === 'listo' && caracteristicas.length === 0 && !edicion && <p>Aún no hay características registradas.</p>}

      {mensaje && !edicion && (
        <p className="mensaje-caracteristica" role={mensaje.error ? 'alert' : 'status'}>{mensaje.texto}</p>
      )}
      {eliminando && <p role="status">Eliminando característica…</p>}
      {edicion && (
        <FormularioCaracteristica datos={edicion} errores={errores} guardando={guardando}
          mensajeError={mensaje?.error ? mensaje.texto : null} onCambiar={cambiarCampo} onGuardar={guardar}
          onCancelar={() => { setEdicion(null); setMensaje(null) }} />
      )}

      {caracteristicas.length > 0 && (
        <div className="contenedor-tabla-caracteristicas">
          <table aria-labelledby="titulo-administracion">
            <thead>
              <tr><th scope="col">ID</th><th scope="col">Ícono</th><th scope="col">Nombre</th><th scope="col">Acciones</th></tr>
            </thead>
            <tbody>
              {caracteristicas.map(caracteristica => (
                <tr key={caracteristica.id}>
                  <td>{caracteristica.id}</td>
                  <td aria-label={Object.hasOwn(ICONOS_CARACTERISTICAS, caracteristica.icon)
                    ? ICONOS_CARACTERISTICAS[caracteristica.icon].nombre : 'Otro'}>
                    <FeatureIcon icono={caracteristica.icon} />
                  </td>
                  <th scope="row">{caracteristica.name}</th>
                  <td>
                    <div className="acciones-caracteristica">
                      <button type="button" disabled={controlesBloqueados} onClick={() => abrirFormulario(caracteristica)}
                        aria-label={'Editar ' + caracteristica.name}>Editar</button>
                      <button type="button" className="boton-caracteristica-eliminar" disabled={controlesBloqueados}
                        aria-label={'Eliminar ' + caracteristica.name}
                        onClick={() => pedirConfirmacion(caracteristica)}>Eliminar</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <dialog ref={confirmacion} className="confirmacion-caracteristica"
        aria-labelledby="titulo-eliminar-caracteristica" aria-describedby="aviso-eliminar-caracteristica"
        onClose={() => setSeleccionada(null)}>
        <h2 id="titulo-eliminar-caracteristica">Eliminar característica</h2>
        <p id="aviso-eliminar-caracteristica">
          ¿Quieres eliminar «{seleccionada?.name}»? Se retirará de todos los espacios asociados.
          Se conservarán los espacios, sus fotografías y sus categorías.
        </p>
        <div className="acciones-caracteristica">
          <button type="button" autoFocus onClick={() => confirmacion.current.close()}>Cancelar</button>
          <button type="button" className="boton-caracteristica-eliminar" onClick={eliminar}>Confirmar eliminación</button>
        </div>
      </dialog>
    </div>
  )
}

export default AdminFeatures
