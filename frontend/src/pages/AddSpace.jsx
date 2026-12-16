import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import CategorySelect from '../components/CategorySelect.jsx'
import FeatureSelect from '../components/FeatureSelect.jsx'
import { enviarPeticion } from '../services/api.js'
import { obtenerErrorFotografia, obtenerErroresCampos } from './formularioEspacio.js'
import './AddSpace.css'

const API_ESPACIOS = '/api/spaces'
const CAMPOS_INICIALES = { nombre: '', descripcion: '', ubicacion: '', precio: '', categoria: '' }

function VistaPrevia({ fotografia, retirar, bloqueada }) {
  const [url, setUrl] = useState('')

  useEffect(() => {
    const temporal = URL.createObjectURL(fotografia.archivo)
    setUrl(temporal)
    return () => URL.revokeObjectURL(temporal)
  }, [fotografia.archivo])

  return (
    <li className="vista-foto">
      {url && <img src={url} alt={'Vista previa de ' + fotografia.archivo.name} />}
      <span>{fotografia.archivo.name}</span>
      <button type="button" disabled={bloqueada} onClick={() => retirar(fotografia.id)}
        aria-label={'Retirar ' + fotografia.archivo.name}>
        Retirar
      </button>
    </li>
  )
}

function AddSpace() {
  const [campos, setCampos] = useState(CAMPOS_INICIALES)
  const [idsCaracteristicas, setIdsCaracteristicas] = useState([])
  const [fotografias, setFotografias] = useState([])
  const [errores, setErrores] = useState({})
  const [erroresFotos, setErroresFotos] = useState([])
  const [resultado, setResultado] = useState(null)
  const [idEspacio, setIdEspacio] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const envioEnCurso = useRef(false)
  const siguienteFoto = useRef(0)
  const bloqueado = guardando || idEspacio !== null

  function cambiarCampo(evento) {
    const { name, value } = evento.target
    setCampos(anterior => ({ ...anterior, [name]: value }))
    setErrores(anterior => ({ ...anterior, [name]: undefined }))
    setResultado(null)
  }

  function seleccionarFotos(evento) {
    const nuevas = []
    const rechazadas = []

    for (const archivo of evento.target.files) {
      const error = obtenerErrorFotografia(archivo)
      if (error) {
        rechazadas.push(error)
      } else {
        nuevas.push({ id: siguienteFoto.current++, archivo })
      }
    }

    setFotografias(anteriores => [...anteriores, ...nuevas])
    setErroresFotos(rechazadas)
    setResultado(null)
    evento.target.value = ''
  }

  function retirarFoto(id) {
    setFotografias(anteriores => anteriores.filter(fotografia => fotografia.id !== id))
    setResultado(null)
  }

  function validarCampos() {
    const nuevosErrores = obtenerErroresCampos(campos)
    setErrores(nuevosErrores)
    return Object.keys(nuevosErrores).length === 0
  }

  async function manejarEnvio(evento) {
    evento.preventDefault()
    if (envioEnCurso.current) return

    setResultado(null)
    if (idEspacio === null && !validarCampos()) return

    envioEnCurso.current = true
    setGuardando(true)

    try {
      let id = idEspacio
      if (id === null) {
        const respuesta = await enviarPeticion(API_ESPACIOS, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: campos.nombre.trim(),
            description: campos.descripcion.trim(),
            location: campos.ubicacion.trim(),
            price: Number(campos.precio),
            categoryId: campos.categoria ? Number(campos.categoria) : null,
            featureIds: idsCaracteristicas,
          }),
        }, 'No se pudo registrar el espacio.')

        const espacio = await respuesta.json().catch(() => null)
        if (!Number.isSafeInteger(espacio?.id) || espacio.id <= 0) {
          throw new Error('La respuesta no incluyó un ID válido. Verifica si el espacio se registró antes de volver a intentar.')
        }
        id = espacio.id
        setIdEspacio(id)
      }

      const fallos = []
      for (const fotografia of fotografias) {
        const datos = new FormData()
        datos.append('file', fotografia.archivo)
        try {
          await enviarPeticion(API_ESPACIOS + '/' + id + '/images', {
            method: 'POST',
            body: datos,
          }, 'No se pudo guardar la fotografía.')
          setFotografias(anteriores => anteriores.filter(pendiente => pendiente.id !== fotografia.id))
        } catch (error) {
          fallos.push(fotografia.archivo.name + ': ' + error.message)
        }
      }

      if (fallos.length > 0) {
        setResultado({
          tipo: 'parcial',
          mensaje: 'El espacio se registró con el ID ' + id + ', pero quedaron fotografías pendientes. Puedes reintentar su carga.',
          detalles: fallos,
        })
        return
      }

      setCampos(CAMPOS_INICIALES)
      setIdsCaracteristicas([])
      setFotografias([])
      setErroresFotos([])
      setIdEspacio(null)
      setResultado({ tipo: 'exito', id, mensaje: 'El espacio y todas las fotografías seleccionadas se guardaron correctamente.' })
    } catch (error) {
      setResultado({ tipo: 'error', mensaje: error.message })
    } finally {
      envioEnCurso.current = false
      setGuardando(false)
    }
  }

  return (
    <>
      <h1 id="titulo-administracion">Agregar espacio</h1>

      <form className="formulario-espacio" onSubmit={manejarEnvio} noValidate>
        <div className="campo-espacio">
          <label htmlFor="espacio-nombre">Nombre</label>
          <input id="espacio-nombre" name="nombre" type="text" required maxLength={150}
            readOnly={bloqueado} value={campos.nombre} onChange={cambiarCampo} aria-invalid={Boolean(errores.nombre)}
            aria-describedby={errores.nombre ? 'error-nombre' : undefined} />
          {errores.nombre && <p className="error-espacio" id="error-nombre" role="alert">{errores.nombre}</p>}
        </div>

        <div className="campo-espacio">
          <label htmlFor="espacio-descripcion">Descripción</label>
          <textarea id="espacio-descripcion" name="descripcion" required rows={4}
            readOnly={bloqueado} value={campos.descripcion} onChange={cambiarCampo} aria-invalid={Boolean(errores.descripcion)}
            aria-describedby={errores.descripcion ? 'error-descripcion' : undefined} />
          {errores.descripcion && <p className="error-espacio" id="error-descripcion" role="alert">{errores.descripcion}</p>}
        </div>

        <div className="fila-formulario-espacio">
          <div className="campo-espacio">
            <label htmlFor="espacio-ubicacion">Ubicación</label>
            <input id="espacio-ubicacion" name="ubicacion" type="text" required maxLength={200}
              readOnly={bloqueado} value={campos.ubicacion} onChange={cambiarCampo} aria-invalid={Boolean(errores.ubicacion)}
              aria-describedby={errores.ubicacion ? 'error-ubicacion' : undefined} />
            {errores.ubicacion && <p className="error-espacio" id="error-ubicacion" role="alert">{errores.ubicacion}</p>}
          </div>

          <div className="campo-espacio precio-espacio">
            <label htmlFor="espacio-precio">Precio en MXN</label>
            <input id="espacio-precio" name="precio" type="number" required min="0.01" step="0.01"
              readOnly={bloqueado} value={campos.precio} onChange={cambiarCampo} aria-invalid={Boolean(errores.precio)}
              aria-describedby={errores.precio ? 'error-precio' : undefined} />
            {errores.precio && <p className="error-espacio" id="error-precio" role="alert">{errores.precio}</p>}
          </div>
        </div>

        <CategorySelect id="espacio-categoria" valor={campos.categoria} bloqueado={bloqueado} onChange={cambiarCampo} />
        <FeatureSelect ids={idsCaracteristicas} bloqueado={bloqueado} onChange={ids => {
          setIdsCaracteristicas(ids)
          setResultado(null)
        }} />

        <div className="campo-espacio">
          <label htmlFor="espacio-fotografias">Fotografías</label>
          <input id="espacio-fotografias" type="file" multiple accept="image/jpeg,image/png"
            aria-describedby={erroresFotos.length ? 'ayuda-fotografias errores-fotografias' : 'ayuda-fotografias'}
            onChange={seleccionarFotos} disabled={bloqueado} />
          <p id="ayuda-fotografias" className="ayuda-espacio">JPEG o PNG, hasta 5 MB por fotografía.</p>
          {erroresFotos.length > 0 && (
            <ul className="errores-fotografias" id="errores-fotografias" role="alert">
              {erroresFotos.map((error, indice) => <li key={indice}>{error}</li>)}
            </ul>
          )}
          {fotografias.length > 0 && (
            <ul className="vistas-fotografias" aria-label="Fotografías seleccionadas">
              {fotografias.map(fotografia => (
                <VistaPrevia key={fotografia.id} fotografia={fotografia} retirar={retirarFoto} bloqueada={bloqueado} />
              ))}
            </ul>
          )}
        </div>

        {guardando && (
          <p className="estado-espacio" role="status">
            {idEspacio === null ? 'Guardando el espacio…' : 'Guardando las fotografías…'}
          </p>
        )}
        {resultado && (
          <div className="estado-espacio" role={resultado.tipo === 'exito' ? 'status' : 'alert'}>
            {resultado.mensaje}{' '}
            {resultado.tipo === 'exito' && (
              <Link to={'/administracion/espacios/' + resultado.id + '/politicas'}>Administrar políticas</Link>
            )}
            {resultado.detalles && (
              <ul className="errores-fotografias">
                {resultado.detalles.map((detalle, indice) => <li key={indice}>{detalle}</li>)}
              </ul>
            )}
          </div>
        )}

        <div className="acciones-espacio">
          <Link to="/administracion">Cancelar</Link>
          <button type="submit" disabled={guardando}>
            {idEspacio === null ? 'Guardar espacio' : 'Reintentar fotografías'}
          </button>
        </div>
      </form>
    </>
  )
}

export default AddSpace
