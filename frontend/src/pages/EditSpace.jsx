import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import CategorySelect from '../components/CategorySelect.jsx'
import FeatureSelect from '../components/FeatureSelect.jsx'
import { enviarPeticion, ORIGEN_API } from '../services/api.js'
import { obtenerErrorFotografia, obtenerErroresCampos } from './formularioEspacio.js'
import './AddSpace.css'
import './EditSpace.css'

const URL_LISTADO = '/administracion/espacios'
const API_ESPACIOS = '/api/spaces'

function EditSpace() {
  const { id } = useParams()
  return <FormularioEdicion key={id} id={id} />
}

function FormularioEdicion({ id }) {
  const urlEspacio = API_ESPACIOS + '/' + encodeURIComponent(id)
  const urlImagenes = urlEspacio + '/images'
  const [campos, setCampos] = useState(null)
  const [caracteristicasActuales, setCaracteristicasActuales] = useState([])
  const [idsCaracteristicas, setIdsCaracteristicas] = useState(null)
  const [fotosGuardadas, setFotosGuardadas] = useState([])
  const [fotosPendientes, setFotosPendientes] = useState([])
  const [errorCarga, setErrorCarga] = useState(null)
  const [errorGaleria, setErrorGaleria] = useState(null)
  const [errores, setErrores] = useState({})
  const [erroresFotos, setErroresFotos] = useState([])
  const [resultado, setResultado] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [soloFotografias, setSoloFotografias] = useState(false)
  const siguienteFoto = useRef(0)
  const envioEnCurso = useRef(false)

  useEffect(() => {
    const controlador = new AbortController()
    const opciones = { signal: controlador.signal }

    async function cargarEspacio() {
      try {
        const [espacio, fotos] = await Promise.all([
          enviarPeticion(urlEspacio, opciones, 'No se pudo cargar el espacio.').then(respuesta => respuesta.json()),
          enviarPeticion(urlImagenes, opciones, 'No se pudieron cargar las fotografías existentes.')
            .then(respuesta => respuesta.json())
            .catch(() => {
              if (!controlador.signal.aborted) setErrorGaleria('No se pudieron cargar las fotografías existentes.')
              return []
            }),
        ])
        if (controlador.signal.aborted) return
        setCampos({
          nombre: espacio.name,
          descripcion: espacio.description,
          ubicacion: espacio.location,
          precio: String(espacio.price),
          categoria: espacio.category?.id == null ? '' : String(espacio.category.id),
          categoriaActual: espacio.category,
        })
        setCaracteristicasActuales(Array.isArray(espacio.features) ? espacio.features : [])
        setFotosGuardadas(fotos)
      } catch (error) {
        if (!controlador.signal.aborted) setErrorCarga(error.message)
      }
    }

    cargarEspacio()
    return () => controlador.abort()
  }, [urlEspacio, urlImagenes])

  function cambiarCampo(evento) {
    const { name, value } = evento.target
    setCampos(anteriores => ({ ...anteriores, [name]: value }))
    setErrores(anteriores => ({ ...anteriores, [name]: undefined }))
    setResultado(null)
  }

  function seleccionarFotos(evento) {
    const aceptadas = []
    const rechazadas = []
    for (const archivo of evento.target.files) {
      const error = obtenerErrorFotografia(archivo)
      if (error) {
        rechazadas.push(error)
      } else {
        aceptadas.push({ id: siguienteFoto.current++, archivo })
      }
    }
    setFotosPendientes(anteriores => [...anteriores, ...aceptadas])
    setErroresFotos(rechazadas)
    evento.target.value = ''
  }

  function retirarFoto(idFoto) {
    setFotosPendientes(anteriores => anteriores.filter(foto => foto.id !== idFoto))
  }

  async function guardarCambios(evento) {
    evento.preventDefault()
    if (envioEnCurso.current) return

    setResultado(null)
    if (!soloFotografias) {
      const erroresCampos = obtenerErroresCampos(campos)
      setErrores(erroresCampos)
      if (Object.keys(erroresCampos).length) return
    }

    envioEnCurso.current = true
    setGuardando(true)
    try {
      if (!soloFotografias) {
        const respuesta = await enviarPeticion(urlEspacio, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: campos.nombre.trim(),
            description: campos.descripcion.trim(),
            location: campos.ubicacion.trim(),
            price: Number(campos.precio),
            categoryId: campos.categoria ? Number(campos.categoria) : null,
            ...(idsCaracteristicas === null ? {} : { featureIds: idsCaracteristicas }),
          }),
        }, 'No se pudieron guardar los cambios.')
        const espacio = await respuesta.json().catch(() => null)
        if (Array.isArray(espacio?.features)) {
          setCaracteristicasActuales(espacio.features)
          setIdsCaracteristicas(null)
        }
      }

      const fallos = []
      for (const foto of fotosPendientes) {
        const datos = new FormData()
        datos.append('file', foto.archivo)
        try {
          const respuesta = await enviarPeticion(urlImagenes, {
            method: 'POST',
            body: datos,
          }, 'No se pudo guardar la fotografía.')
          const guardada = await respuesta.json().catch(() => null)
          retirarFoto(foto.id)
          if (guardada?.imagePath) {
            setFotosGuardadas(anteriores => [...anteriores, guardada])
          } else {
            setErrorGaleria('Se guardó una fotografía que aún no se pudo mostrar. Recarga la página para verla.')
          }
        } catch (error) {
          fallos.push(foto.archivo.name + ': ' + error.message)
        }
      }

      setSoloFotografias(fallos.length > 0)
      if (fallos.length) {
        setResultado({
          tipo: 'parcial',
          texto: 'Los datos del espacio se guardaron. Puedes reintentar las fotografías pendientes.',
          detalles: fallos,
        })
      } else {
        setErroresFotos([])
        setResultado({ tipo: 'exito', texto: 'Los cambios del espacio se guardaron correctamente.' })
      }
    } catch (error) {
      setResultado({ tipo: 'error', texto: error.message })
    } finally {
      envioEnCurso.current = false
      setGuardando(false)
    }
  }

  const camposBloqueados = guardando || soloFotografias
  const textoGuardar = soloFotografias
    ? (fotosPendientes.length ? 'Reintentar fotografías' : 'Finalizar edición')
    : 'Guardar cambios'

  return (
    <>
      <h1 id="titulo-administracion">Editar espacio</h1>
      {campos && !camposBloqueados && (
        <Link to={URL_LISTADO + '/' + id + '/politicas'}>Administrar políticas</Link>
      )}
      {errorCarga && <p className="estado-espacio" role="alert">{errorCarga}</p>}
      {!campos && !errorCarga && <p role="status">Cargando espacio…</p>}
      {!campos && errorCarga && <Link to={URL_LISTADO}>Regresar a la lista de espacios</Link>}

      {campos && (
        <form className="formulario-espacio formulario-editar-espacio" onSubmit={guardarCambios} noValidate>
          <div className="campo-espacio">
            <label htmlFor="editar-nombre">Nombre</label>
            <input id="editar-nombre" name="nombre" required maxLength={150} value={campos.nombre}
              onChange={cambiarCampo} readOnly={camposBloqueados} aria-invalid={Boolean(errores.nombre)}
              aria-describedby={errores.nombre ? 'error-editar-nombre' : undefined} />
            {errores.nombre && <p className="error-espacio" id="error-editar-nombre" role="alert">{errores.nombre}</p>}
          </div>

          <div className="campo-espacio">
            <label htmlFor="editar-descripcion">Descripción</label>
            <textarea id="editar-descripcion" name="descripcion" required rows={4} value={campos.descripcion}
              onChange={cambiarCampo} readOnly={camposBloqueados} aria-invalid={Boolean(errores.descripcion)}
              aria-describedby={errores.descripcion ? 'error-editar-descripcion' : undefined} />
            {errores.descripcion && <p className="error-espacio" id="error-editar-descripcion" role="alert">{errores.descripcion}</p>}
          </div>

          <div className="fila-formulario-espacio">
            <div className="campo-espacio">
              <label htmlFor="editar-ubicacion">Ubicación</label>
              <input id="editar-ubicacion" name="ubicacion" required maxLength={200} value={campos.ubicacion}
                onChange={cambiarCampo} readOnly={camposBloqueados} aria-invalid={Boolean(errores.ubicacion)}
                aria-describedby={errores.ubicacion ? 'error-editar-ubicacion' : undefined} />
              {errores.ubicacion && <p className="error-espacio" id="error-editar-ubicacion" role="alert">{errores.ubicacion}</p>}
            </div>
            <div className="campo-espacio precio-espacio">
              <label htmlFor="editar-precio">Precio en MXN</label>
              <input id="editar-precio" name="precio" type="number" required min="0.01" step="0.01" value={campos.precio}
                onChange={cambiarCampo} readOnly={camposBloqueados} aria-invalid={Boolean(errores.precio)}
                aria-describedby={errores.precio ? 'error-editar-precio' : undefined} />
              {errores.precio && <p className="error-espacio" id="error-editar-precio" role="alert">{errores.precio}</p>}
            </div>
          </div>

          <CategorySelect id="editar-categoria" valor={campos.categoria} categoriaActual={campos.categoriaActual}
            bloqueado={camposBloqueados} onChange={cambiarCampo} />
          <FeatureSelect ids={idsCaracteristicas ?? caracteristicasActuales.map(({ id }) => id)}
            iniciales={caracteristicasActuales} bloqueado={camposBloqueados} onChange={ids => {
              setIdsCaracteristicas(ids)
              setResultado(null)
            }} />

          <section className="campo-espacio fotos-de-edicion" aria-labelledby="titulo-fotos-guardadas">
            <h2 id="titulo-fotos-guardadas">Fotografías guardadas</h2>
            {errorGaleria && <p className="error-espacio" role="alert">{errorGaleria}</p>}
            {!fotosGuardadas.length && !errorGaleria && <p className="ayuda-espacio">Este espacio aún no tiene fotografías.</p>}
            {fotosGuardadas.length > 0 && (
              <ul className="vistas-fotografias">
                {fotosGuardadas.map((foto, indice) => {
                  const nombre = foto.imagePath?.split(/[\\/]/).pop()
                  if (!nombre || nombre === '.' || nombre === '..') return null
                  return (
                    <li key={foto.id} className="vista-foto">
                      <img src={ORIGEN_API + urlImagenes + '/' + encodeURIComponent(nombre)}
                        alt={'Fotografía ' + (indice + 1) + ' del espacio'} loading="lazy" />
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <div className="campo-espacio">
            <label htmlFor="editar-fotografias">Agregar fotografías</label>
            <input id="editar-fotografias" type="file" multiple accept="image/jpeg,image/png"
              disabled={guardando} onChange={seleccionarFotos} aria-describedby="ayuda-editar-fotografias" />
            <p className="ayuda-espacio" id="ayuda-editar-fotografias">JPEG o PNG, hasta 5 MB por fotografía.</p>
            {erroresFotos.length > 0 && (
              <ul className="errores-fotografias" role="alert">
                {erroresFotos.map((error, indice) => <li key={indice}>{error}</li>)}
              </ul>
            )}
            {fotosPendientes.length > 0 && (
              <ul className="fotos-pendientes-edicion" aria-label="Fotografías pendientes">
                {fotosPendientes.map(foto => (
                  <li key={foto.id}>
                    {foto.archivo.name}
                    <button type="button" disabled={guardando} onClick={() => retirarFoto(foto.id)}
                      aria-label={'Retirar ' + foto.archivo.name}>Retirar</button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {guardando && <p className="estado-espacio" role="status">Guardando cambios…</p>}
          {resultado && (
            <div className="estado-espacio" role={resultado.tipo === 'exito' ? 'status' : 'alert'}>
              {resultado.texto}
              {resultado.detalles && (
                <ul className="errores-fotografias">
                  {resultado.detalles.map((detalle, indice) => <li key={indice}>{detalle}</li>)}
                </ul>
              )}
            </div>
          )}
          <div className="acciones-espacio">
            <Link to={URL_LISTADO}>Cancelar</Link>
            <button type="submit" disabled={guardando}>{textoGuardar}</button>
          </div>
        </form>
      )}
    </>
  )
}

export default EditSpace
