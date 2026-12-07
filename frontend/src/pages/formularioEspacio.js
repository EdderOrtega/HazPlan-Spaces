const LIMITE_FOTO = 5 * 1024 * 1024
const TIPOS_FOTO = ['image/jpeg', 'image/png']

export async function enviarPeticion(url, opciones, mensajeError) {
  let respuesta
  try {
    respuesta = await fetch(url, opciones)
  } catch {
    throw new Error('No se pudo conectar con el servidor.')
  }

  if (!respuesta.ok) {
    const error = await respuesta.json().catch(() => null)
    const mensaje = error?.mensaje ?? error?.message
    throw new Error(typeof mensaje === 'string' && mensaje.trim() ? mensaje : mensajeError)
  }
  return respuesta
}

export function obtenerErrorFotografia(archivo) {
  if (!TIPOS_FOTO.includes(archivo.type)) {
    return archivo.name + ': solo se permiten fotos JPEG o PNG.'
  }
  if (archivo.size === 0 || archivo.size > LIMITE_FOTO) {
    return archivo.name + ': el archivo debe tener contenido y pesar hasta 5 MB.'
  }
  return null
}

export function obtenerErroresCampos(campos) {
  const errores = {}

  if (!campos.nombre.trim()) {
    errores.nombre = 'Escribe el nombre del espacio.'
  } else if (campos.nombre.length > 150) {
    errores.nombre = 'El nombre admite hasta 150 caracteres.'
  }

  if (!campos.descripcion.trim()) {
    errores.descripcion = 'Escribe una descripción del espacio.'
  }

  if (!campos.ubicacion.trim()) {
    errores.ubicacion = 'Escribe la ubicación del espacio.'
  } else if (campos.ubicacion.length > 200) {
    errores.ubicacion = 'La ubicación admite hasta 200 caracteres.'
  }

  const precio = Number(campos.precio)
  if (!Number.isFinite(precio) || precio <= 0) {
    errores.precio = 'Ingresa un precio mayor que cero.'
  } else if (!/^(?:\d+|\d*\.\d{1,2})$/.test(campos.precio)) {
    errores.precio = 'Ingresa el precio con hasta dos decimales.'
  }

  return errores
}
