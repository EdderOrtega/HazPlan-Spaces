const formatoMonterrey = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Monterrey', year: 'numeric', month: '2-digit', day: '2-digit',
})
const formatoCorto = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' })

export function fechaLocal(iso) {
  const [anio, mes, dia] = iso.split('-').map(Number)
  return new Date(anio, mes - 1, dia, 12)
}

export function fechaISO(fecha) {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return fecha.getFullYear() + '-' + mes + '-' + dia
}

export function hoyEnMonterrey() {
  const partes = formatoMonterrey.formatToParts()
  const obtener = tipo => partes.find(parte => parte.type === tipo).value
  return obtener('year') + '-' + obtener('month') + '-' + obtener('day')
}

export function sumarDias(iso, dias) {
  const fecha = fechaLocal(iso)
  fecha.setDate(fecha.getDate() + dias)
  return fechaISO(fecha)
}

export function cambiarMes(iso, pasos) {
  const fecha = fechaLocal(iso)
  fecha.setDate(1)
  fecha.setMonth(fecha.getMonth() + pasos)
  return fechaISO(fecha)
}

export function diasInclusivos(inicio, fin) {
  // Las fechas ISO sin hora se comparan en UTC para evitar cambios de horario.
  return (Date.parse(fin) - Date.parse(inicio)) / 86400000 + 1
}

export function formatearFecha(iso) {
  return formatoCorto.format(fechaLocal(iso))
}

export function formatearRango({ inicio, fin }) {
  const inicial = formatearFecha(inicio)
  return inicio === fin ? inicial : inicial + ' – ' + formatearFecha(fin)
}
