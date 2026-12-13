export function limpiarTexto(valor) {
  return valor.trim().replace(/\s+/g, ' ')
}

export function normalizarTexto(valor = '') {
  return limpiarTexto(valor ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es-MX')
}

export function sugerenciasDe(texto, opciones) {
  const consulta = normalizarTexto(texto)
  if (!consulta) return []

  const iniciales = []
  const parciales = []
  const vistas = new Set()
  for (const opcion of opciones) {
    const clave = normalizarTexto(opcion)
    if (!clave.includes(consulta) || vistas.has(clave)) continue
    vistas.add(clave)
    const grupo = clave.startsWith(consulta) ? iniciales : parciales
    grupo.push(limpiarTexto(opcion))
  }
  return [...iniciales, ...parciales].slice(0, 6)
}
