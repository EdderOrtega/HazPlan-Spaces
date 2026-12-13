import { useEffect, useMemo, useRef, useState } from 'react'
import Categories from '../components/Categories.jsx'
import Recommendations from '../components/Recommendations.jsx'
import SearchBar from '../components/SearchBar.jsx'
import { limpiarTexto, normalizarTexto } from '../components/busquedaEspacios.js'
import { useCategorias } from '../components/useCategorias.js'
import { enviarPeticion } from '../services/api.js'
import './Home.css'

const BUSQUEDA_VACIA = { texto: '', rango: null }
const SIN_FECHAS = { estado: 'inactiva' }
const ERROR_DISPONIBILIDAD = 'No se pudo consultar la disponibilidad.'

function ordenarEspacios(espacios) {
  const unicos = [...new Map(
    espacios.filter(espacio => espacio?.id != null).map(espacio => [espacio.id, espacio]),
  ).values()]

  for (let i = unicos.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const espacio = unicos[i]
    unicos[i] = unicos[j]
    unicos[j] = espacio
  }

  return unicos
}

function Home() {
  const [catalogo, setCatalogo] = useState({ estado: 'cargando', espacios: [] })
  const listadoCategorias = useCategorias()
  const [borrador, setBorrador] = useState(BUSQUEDA_VACIA)
  const [busqueda, setBusqueda] = useState(BUSQUEDA_VACIA)
  const [disponibilidad, setDisponibilidad] = useState(SIN_FECHAS)
  const [seleccionadas, setSeleccionadas] = useState([])
  const [pagina, setPagina] = useState(1)
  const solicitudDisponibilidad = useRef(null)

  useEffect(() => {
    const controlador = new AbortController()

    async function cargarEspacios() {
      try {
        const respuesta = await enviarPeticion('/api/spaces', { signal: controlador.signal })
        const espacios = await respuesta.json()
        if (!Array.isArray(espacios)) throw new Error()
        if (!controlador.signal.aborted) {
          setCatalogo({ estado: 'listo', espacios: ordenarEspacios(espacios) })
        }
      } catch {
        if (!controlador.signal.aborted) setCatalogo({ estado: 'error', espacios: [] })
      }
    }

    cargarEspacios()
    return () => controlador.abort()
  }, [])

  useEffect(() => () => solicitudDisponibilidad.current?.abort(), [])

  const sugerencias = useMemo(() => [
    ...catalogo.espacios.flatMap(espacio => [espacio.name, espacio.location, espacio.category?.title]),
    ...listadoCategorias.categorias.map(categoria => categoria.title),
  ].filter(opcion => typeof opcion === 'string'), [catalogo.espacios, listadoCategorias.categorias])

  const filtrados = useMemo(() => {
    if (busqueda.rango && disponibilidad.estado !== 'listo') return []
    const texto = normalizarTexto(busqueda.texto)
    const palabras = texto ? texto.split(' ') : []
    return catalogo.espacios.filter(espacio => {
      if (seleccionadas.length && !seleccionadas.includes(espacio.category?.id)) return false
      if (busqueda.rango && !disponibilidad.ids.has(espacio.id)) return false
      if (!palabras.length) return true
      const campos = [espacio.name, espacio.location, espacio.category?.title, espacio.description].map(normalizarTexto)
      return palabras.every(palabra => campos.some(campo => campo.includes(palabra)))
    })
  }, [busqueda, catalogo.espacios, disponibilidad, seleccionadas])

  function seleccionarCategoria(id) {
    setSeleccionadas(anteriores => anteriores.includes(id)
      ? anteriores.filter(categoria => categoria !== id)
      : [...anteriores, id])
    setPagina(1)
  }

  function limpiarFiltros() {
    setSeleccionadas([])
    setPagina(1)
  }

  async function consultarDisponibilidad(rango) {
    solicitudDisponibilidad.current?.abort()
    solicitudDisponibilidad.current = null
    if (!rango) {
      setDisponibilidad(SIN_FECHAS)
      return
    }

    const controlador = new AbortController()
    solicitudDisponibilidad.current = controlador
    setDisponibilidad({ estado: 'cargando' })
    const parametros = new URLSearchParams({ startDate: rango.inicio, endDate: rango.fin })
    try {
      const respuesta = await enviarPeticion('/api/spaces/availability?' + parametros,
        { signal: controlador.signal }, ERROR_DISPONIBILIDAD)
      const { availableSpaceIds } = await respuesta.json()
      if (!Array.isArray(availableSpaceIds) || availableSpaceIds.some(id => !Number.isSafeInteger(id) || id <= 0)) {
        throw new Error(ERROR_DISPONIBILIDAD)
      }
      if (!controlador.signal.aborted) {
        setDisponibilidad({ estado: 'listo', ids: new Set(availableSpaceIds) })
      }
    } catch (error) {
      if (!controlador.signal.aborted) {
        setDisponibilidad({
          estado: 'error',
          mensaje: error.tipo === 'conexion' ? 'No pudimos conectar para consultar la disponibilidad.'
            : error.status === 400 ? error.message : ERROR_DISPONIBILIDAD,
        })
      }
    }
  }

  function aplicarBusqueda(criterios) {
    setBusqueda(criterios)
    setPagina(1)
    consultarDisponibilidad(criterios.rango)
  }

  function buscar() {
    const criterios = { ...borrador, texto: limpiarTexto(borrador.texto) }
    setBorrador(criterios)
    aplicarBusqueda(criterios)
  }

  function limpiarBusqueda() {
    setBorrador(BUSQUEDA_VACIA)
    aplicarBusqueda(BUSQUEDA_VACIA)
  }

  const activa = Boolean(busqueda.texto || busqueda.rango)
  const categoriasActivas = listadoCategorias.categorias.filter(categoria => seleccionadas.includes(categoria.id))

  return (
    <main className="home">
      <SearchBar borrador={borrador} sugerencias={sugerencias} activa={activa}
        onCambiar={setBorrador} onBuscar={buscar} onLimpiar={limpiarBusqueda} />

      <div className="home-content">
        <Categories listado={listadoCategorias} seleccionadas={seleccionadas}
          onSeleccionar={seleccionarCategoria} onLimpiar={limpiarFiltros} />
        <Recommendations catalogo={catalogo} filtrados={filtrados} busqueda={busqueda} activa={activa}
          disponibilidad={disponibilidad} categoriasActivas={categoriasActivas}
          paginaActual={pagina} onCambiarPagina={setPagina} onLimpiarBusqueda={limpiarBusqueda}
          onLimpiarFiltros={limpiarFiltros} onReintentar={() => consultarDisponibilidad(busqueda.rango)} />
      </div>
    </main>
  )
}

export default Home
