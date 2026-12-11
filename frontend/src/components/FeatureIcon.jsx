export const ICONOS_CARACTERISTICAS = {
  parking: { nombre: 'Estacionamiento', trazo: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z M10 17V7h3a2.5 2.5 0 0 1 0 5h-3' },
  pool: { nombre: 'Alberca', trazo: 'M7 13V5a2 2 0 1 1 4 0m3 8V5a2 2 0 1 1 4 0M7 8h7m-7 3h7M3 16c2 0 2-2 4-2s2 2 5 2 3-2 5-2 2 2 4 2M3 21c2 0 2-2 4-2s2 2 5 2 3-2 5-2 2 2 4 2' },
  wifi: { nombre: 'Wi-Fi', trazo: 'M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0m-11 4a6 6 0 0 1 8 0m-4 4h.01' },
  'air-conditioning': { nombre: 'Aire acondicionado', trazo: 'M12 2v20M3.3 7l17.4 10m0-10L3.3 17M9 4l3 3 3-3M9 20l3-3 3 3M3.5 10.5l4.1-1.1-1.1-4.1m14 8.2-4.1 1.1 1.1 4.1M17.5 5.3l-1.1 4.1 4.1 1.1m-14 8.2 1.1-4.1-4.1-1.1' },
  bathroom: { nombre: 'Baños', trazo: 'M4 3h6v9H4zM6 6h1m3 6h10a6 6 0 0 1-6 6h-3l-1 3H7v-6m3 3v3h7v-3' },
  lighting: { nombre: 'Iluminación', trazo: 'M9 18h6m-5 3h4m-5-6v-1a5 5 0 1 1 6 0v1M3 9h2m14 0h2M5 3l1.5 1.5M19 3l-1.5 1.5' },
  grill: { nombre: 'Asador', trazo: 'M4 10h16a8 8 0 0 1-16 0zm5 7-2 4m8-4 2 4M8 7c-2-2 2-3 0-5m4 5c-2-2 2-3 0-5m4 5c-2-2 2-3 0-5' },
  shower: { nombre: 'Regaderas', trazo: 'M3 9a5 5 0 0 1 9-3l2 2m-6 5 6-6 4 4-6 6zm8 3 1.5 1.5m1-4 1.5 1.5m-6 4 1.5 1.5m3.5-2 1.5 1.5' },
  covered: { nombre: 'Área techada', trazo: 'm2 11 10-7 10 7H2zm3 0v9m14-9v9M3 20h18' },
  'changing-room': { nombre: 'Vestidores', trazo: 'm8 4-5 3 2 5 3-1v9h8v-9l3 1 2-5-5-3a4 4 0 0 1-8 0z' },
  accessibility: { nombre: 'Accesibilidad', trazo: 'M12 3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3zm-7 6 7 1 7-1m-7 1v5m0 0-4 6m4-6 4 6' },
  security: { nombre: 'Seguridad', trazo: 'M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6l-7-3zM9 12l2 2 4-4' },
  cafeteria: { nombre: 'Cafetería', trazo: 'M4 8h13v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8zm13 1h2a2 2 0 0 1 0 4h-2M3 21h16M8 5V3m4 2V3' },
  sound: { nombre: 'Equipo de sonido', trazo: 'M3 9h4l5-4v14l-5-4H3V9zm13 0a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12' },
  garden: { nombre: 'Jardín', trazo: 'M12 20v-8m0 2C6 14 4 10 4 6c5 0 8 3 8 8zm0-2c0-5 3-8 8-8 0 5-3 8-8 8zM5 20h14' },
  kitchen: { nombre: 'Cocina', trazo: 'M5 10h14v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-7zm-3 0h20M8 7h8m-4 0V4' },
  furniture: { nombre: 'Mobiliario', trazo: 'M6 11V8a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v3M3 12a2 2 0 0 1 4 0v3h10v-3a2 2 0 0 1 4 0v6H3v-6zm3 6v3m12-3v3' },
  'sports-equipment': { nombre: 'Equipo deportivo', trazo: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3v18M6 5.5a9 9 0 0 1 0 13m12-13a9 9 0 0 0 0 13' },
  electricity: { nombre: 'Electricidad', trazo: 'm13 2-9 12h7l-1 8 10-12h-7l1-8z' },
  'drinking-water': { nombre: 'Agua potable', trazo: 'M5 4h14l-2 16H7L5 4zm2 5h10m-5 2c-1 1.3-2 2.4-2 3.5a2 2 0 0 0 4 0c0-1.1-1-2.2-2-3.5z' },
  other: { nombre: 'Otro', trazo: 'M5 12h.01m7 0h.01m7 0h.01' },
}

function FeatureIcon({ icono }) {
  const { trazo } = Object.hasOwn(ICONOS_CARACTERISTICAS, icono)
    ? ICONOS_CARACTERISTICAS[icono]
    : ICONOS_CARACTERISTICAS.other

  return (
    <svg className="icono-caracteristica" aria-hidden="true" viewBox="0 0 24 24" width="24" height="24"
      fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"
      focusable="false">
      <path d={trazo} />
    </svg>
  )
}

export default FeatureIcon
