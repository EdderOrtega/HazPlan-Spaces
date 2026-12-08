const ATOMO_CORREO = "[a-z0-9!#$%&'*+/=?^_`{|}~-]+"
const ETIQUETA_DOMINIO = '[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?'
const FORMATO_CORREO = new RegExp(
  '^' + ATOMO_CORREO + '(?:\\.' + ATOMO_CORREO + ')*@(?:' + ETIQUETA_DOMINIO + '\\.)+' + ETIQUETA_DOMINIO + '$',
  'i',
)

export function tieneFormatoDeCorreo(correo) {
  return correo.length <= 150 && correo.indexOf('@') <= 64 && FORMATO_CORREO.test(correo)
}
