import { enviarPeticion } from '../services/api.js'
import { diasInclusivos, fechaISO, fechaLocal, hoyEnMonterrey } from './fechasBusqueda.js'

export function fechaValida(fecha) {
  return typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && fechaISO(fechaLocal(fecha)) === fecha
}

export function validarRango({ inicio, fin }, hoy) {
  if (!fechaValida(inicio) || !fechaValida(fin) || inicio > fin) return 'El rango de fechas no es válido.'
  if (inicio < hoy) return 'La fecha inicial no puede ser anterior a hoy en Monterrey.'
  if (diasInclusivos(inicio, fin) > 366) return 'Puedes seleccionar un máximo de 366 días, incluidos ambos extremos.'
  return ''
}

export function hayOcupacion({ inicio, fin }, ocupados) {
  return ocupados.some(rango => rango.startDate <= fin && rango.endDate >= inicio)
}

export async function consultar(espacioId, inicio, fin, signal) {
  const parametros = new URLSearchParams({ startDate: inicio, endDate: fin })
  const ruta = '/api/spaces/' + encodeURIComponent(espacioId) + '/availability?' + parametros
  const respuesta = await enviarPeticion(ruta, { signal, cache: 'no-store' })
  const { spaceId, startDate, endDate, today, occupiedRanges } = await respuesta.json()
  if (spaceId !== espacioId || startDate !== inicio || endDate !== fin || !fechaValida(today) ||
    !Array.isArray(occupiedRanges) || !occupiedRanges.every(rango =>
      fechaValida(rango?.startDate) && fechaValida(rango.endDate) && inicio <= rango.startDate &&
      rango.startDate <= rango.endDate && rango.endDate <= fin)) {
    throw new Error('Respuesta de disponibilidad incompleta.')
  }
  return { inicio, fin, hoy: today, ocupados: occupiedRanges }
}

export function mensajeError(error) {
  if (error.tipo === 'conexion') return 'No pudimos conectar con el servidor. Comprueba tu conexión.'
  if (error.status === 404) return 'Este espacio ya no existe.'
  if (error.status === 400) return 'El periodo solicitado no es válido.'
  return 'No pudimos consultar la disponibilidad de este espacio.'
}

export function rutaReserva(reserva) {
  if (!reserva || !Number.isSafeInteger(reserva.espacioId) || reserva.espacioId <= 0 ||
    validarRango(reserva, hoyEnMonterrey())) return null

  const parametros = new URLSearchParams({ startDate: reserva.inicio, endDate: reserva.fin })
  return '/espacios/' + reserva.espacioId + '/reservar?' + parametros
}

const pesos = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', currencyDisplay: 'code' })

export function estimarPrecio(precio, dias) {
  const centavos = Math.round(precio * 100)
  return {
    diario: pesos.format(centavos / 100),
    total: pesos.format(centavos * dias / 100),
  }
}
