import { useState, useEffect, useCallback } from 'react'
import { recorridosAPI, lineasAPI } from '../services/api'

// ── Coordenadas aproximadas por zona (Ciudad de Guatemala) ─────────────────
const ZONA_COORDS = {
  1:  [14.6408, -90.5133],
  2:  [14.6534, -90.5050],
  3:  [14.6244, -90.5300],
  4:  [14.6189, -90.5211],
  5:  [14.6298, -90.5178],
  6:  [14.6617, -90.4993],
  7:  [14.6203, -90.5485],
  8:  [14.6139, -90.5346],
  9:  [14.6088, -90.5190],
  10: [14.6150, -90.5100],
  11: [14.6342, -90.5373],
  12: [14.6033, -90.5413],
  13: [14.5874, -90.5271],
  14: [14.5945, -90.5044],
  17: [14.6436, -90.4778],
  18: [14.6484, -90.4625],
  19: [14.6550, -90.4700],
}

// Límites geográficos de Guatemala (bounding box)
const GT_BOUNDS = { minLat: 13.7, maxLat: 17.9, minLng: -92.3, maxLng: -88.2 }

function validarCoords(lat, lng) {
  return lat > GT_BOUNDS.minLat && lat < GT_BOUNDS.maxLat &&
         lng > GT_BOUNDS.minLng && lng < GT_BOUNDS.maxLng
}

function getLatLng(estacion) {
  if (!estacion) return null
  // 1° Prioridad: coordenadas GPS reales y válidas
  if (estacion.latitud && estacion.longitud) {
    const lat = parseFloat(estacion.latitud)
    const lng = parseFloat(estacion.longitud)
    if (validarCoords(lat, lng)) return [lat, lng]
    // Coords inválidas (ej: sin punto decimal) → fallback
    console.warn(`[LIVE] Coords inválidas en "${estacion.nombre}": lat=${lat} lng=${lng}`)
  }
  // 2° Fallback: centroide de zona + jitter pequeño
  const base = ZONA_COORDS[estacion.zona] || ZONA_COORDS[1]
  const s = estacion.id || 0
  return [
    base[0] + ((s * 7919) % 200 - 100) * 0.00002,
    base[1] + ((s * 6271) % 200 - 100) * 0.00002,
  ]
}

// ── Proyección Web Mercator → píxeles ─────────────────────────────────────
// Google Maps "My Maps" embed respeta ll= y z= como centro/zoom inicial.
// Con esos valores podemos calcular exactamente donde cae cada lat/lng en píxeles.
function latLngToPx(lat, lng, cLat, cLng, zoom, W, H) {
  const WORLD = 256 * Math.pow(2, zoom)
  const toX = l => ((l + 180) / 360) * WORLD
  const toY = l => {
    const r = l * Math.PI / 180
    return (0.5 - Math.log(Math.tan(Math.PI / 4 + r / 2)) / (2 * Math.PI)) * WORLD
  }
  return {
    x: W / 2 + (toX(lng) - toX(cLng)),
    y: H / 2 + (toY(lat) - toY(cLat)),
  }
}

// ── Parsea center y zoom del URL del My Maps (parámetros ll= y z=) ─────────
function parseMapaUrl(url) {
  if (!url) return null
  try {
    const u   = new URL(url)
    const ll  = u.searchParams.get('ll')
    const z   = parseInt(u.searchParams.get('z') || '14')
    if (!ll) return null
    const [lat, lng] = ll.split(',').map(Number)
    if (isNaN(lat) || isNaN(lng)) return null
    return { center: [lat, lng], zoom: z }
  } catch { return null }
}

// ── Convierte viewer URL → embed URL (mismo mid, ll, z) ───────────────────
function toEmbedUrl(url) {
  if (!url) return null
  try {
    const u   = new URL(url)
    const mid = u.searchParams.get('mid')
    const ll  = u.searchParams.get('ll')
    const z   = u.searchParams.get('z')
    if (!mid) return null
    let embed = `https://www.google.com/maps/d/embed?mid=${mid}`
    if (ll) embed += `&ll=${ll}`
    if (z)  embed += `&z=${z}`
    return embed
  } catch { return null }
}

const LINE_COLORS = {
  1: '#60a5fa', 2: '#f87171', 6: '#4ade80',
  7: '#fb923c', 12: '#c084fc', 13: '#2dd4bf', 18: '#facc15',
}

// ── SVG bus articulado Transmetro Guatemala ───────────────────────────────
const BusSVG = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 36" width="88" height="36">
    <ellipse cx="44" cy="34.5" rx="40" ry="2.8" fill="rgba(0,0,0,0.35)"/>
    <rect x="38" y="4" width="48" height="23" rx="3.5" fill="#15803d"/>
    <rect x="2"  y="4" width="42" height="23" rx="3.5" fill="#16a34a"/>
    <rect x="37" y="5" width="9"  height="21" fill="#134e2a"/>
    <rect x="38.5" y="6.5" width="6" height="18" rx="1" fill="#0f3d21"/>
    <rect x="3"  y="4" width="40" height="6" rx="2.5" fill="#22c55e"/>
    <rect x="39" y="4" width="46" height="6" rx="2.5" fill="#1ca34a"/>
    <polygon points="2,9 17,7 17,22 2,23" fill="#bfdbfe" opacity="0.88"/>
    <rect x="19" y="8" width="16" height="11" rx="2" fill="#bfdbfe" opacity="0.82"/>
    <rect x="47" y="8" width="13" height="11" rx="2" fill="#bfdbfe" opacity="0.82"/>
    <rect x="62" y="8" width="13" height="11" rx="2" fill="#bfdbfe" opacity="0.82"/>
    <rect x="77" y="8" width="9"  height="11" rx="2" fill="#bfdbfe" opacity="0.82"/>
    <rect x="2"  y="23" width="84" height="4" rx="1.5" fill="#14532d"/>
    <rect x="18" y="4" width="2" height="23" fill="#134e2a" opacity="0.6"/>
    <rect x="45" y="4" width="2" height="23" fill="#0f3d21" opacity="0.8"/>
    <circle cx="10" cy="30" r="5.5" fill="#1e293b"/>
    <circle cx="10" cy="30" r="2.2" fill="#64748b"/>
    <circle cx="30" cy="30" r="5.5" fill="#1e293b"/>
    <circle cx="30" cy="30" r="2.2" fill="#64748b"/>
    <circle cx="58" cy="30" r="5.5" fill="#1e293b"/>
    <circle cx="58" cy="30" r="2.2" fill="#64748b"/>
    <circle cx="76" cy="30" r="5.5" fill="#1e293b"/>
    <circle cx="76" cy="30" r="2.2" fill="#64748b"/>
    <rect x="2"  y="11" width="3" height="6" rx="1.5" fill="#fef08a"/>
    <rect x="83" y="10" width="3" height="4" rx="1" fill="#fca5a5"/>
    <rect x="83" y="16" width="3" height="4" rx="1" fill="#ef4444"/>
    <text x="26" y="20" textAnchor="middle" fill="#bbf7d0" fontSize="5"
      fontFamily="Arial,sans-serif" fontWeight="bold" letterSpacing="0.8">TRANSMETRO</text>
  </svg>
)

const REFRESH_SEC = 30

export default function RecorridosLivePage() {
  const [lineas, setLineas]           = useState([])
  const [buses,  setBuses]            = useState([])
  const [loading, setLoading]         = useState(true)
  const [lineaFiltro, setLineaFiltro] = useState('all')
  const [lastUpdate, setLastUpdate]   = useState(null)
  const [countdown, setCountdown]     = useState(REFRESH_SEC)
  const [mapW, setMapW]               = useState(880)
  const [mapH, setMapH]               = useState(540)
  const [hoveredBus, setHoveredBus]   = useState(null)

  const log = useCallback((msg, type = 'info') => {
    console.log(`[LIVE][${type}] ${msg}`)
  }, [])

  // Medir dimensiones reales con ResizeObserver
  const containerRef = useCallback(node => {
    if (!node) return
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect
      if (width > 0)  setMapW(width)
      if (height > 0) setMapH(height)
    })
    ro.observe(node)
  }, [])

  // ── Fetch recorridos ──────────────────────────────────────────────────────
  const fetchRecorridos = useCallback(async () => {
    try {
      const res = await recorridosAPI.getRecientes(500)
      const all = res.data
      log(`API: ${all.length} recorridos`, all.length > 0 ? 'ok' : 'warn')

      // Último recorrido por bus
      const byBus = {}
      for (const r of all) {
        const prev = byBus[r.bus_id]
        if (!prev || new Date(r.hora_llegada) > new Date(prev.hora_llegada))
          byBus[r.bus_id] = r
      }
      const lista = Object.values(byBus)
      lista.forEach(r => {
        const ll = getLatLng(r.estacion)
        log(`  Bus ${r.bus?.numero_placa}: zona=${r.estacion?.zona} est="${r.estacion?.nombre}" linea=${r.linea?.numero ?? '—'} ll=[${ll?.map(v => v.toFixed(5)).join(',')}]`, 'info')
      })
      setBuses(lista)
      setLastUpdate(new Date())
    } catch (e) { log(`ERROR fetch: ${e.message}`, 'error') }
  }, [log])

  useEffect(() => {
    ;(async () => {
      try {
        const lRes = await lineasAPI.getAll()
        setLineas(lRes.data)
        log(`Líneas cargadas: ${lRes.data.length}`, 'ok')
        await fetchRecorridos()
      } catch (e) { log(`ERROR carga: ${e.message}`, 'error') }
      finally { setLoading(false) }
    })()
  }, [fetchRecorridos, log])

  useEffect(() => {
    const iv = setInterval(() => {
      setCountdown(p => { if (p <= 1) { fetchRecorridos(); return REFRESH_SEC } return p - 1 })
    }, 1000)
    return () => clearInterval(iv)
  }, [fetchRecorridos])

  // ── Datos derivados ───────────────────────────────────────────────────────
  const lineaObj  = lineas.find(l => String(l.numero) === lineaFiltro) || null
  const embedUrl  = lineaObj ? toEmbedUrl(lineaObj.mapa_url) : null
  const mapParams = lineaObj ? parseMapaUrl(lineaObj.mapa_url) : null
  const mapCenter = mapParams?.center || [14.628, -90.514]
  const mapZoom   = mapParams?.zoom   || 13

  // Buses filtrados para el panel lateral (para saber cuáles pertenecen a la línea)
  const busesFiltrados = lineaFiltro === 'all'
    ? buses
    : buses.filter(b => b.linea?.numero === parseInt(lineaFiltro))

  const busesParaMapa = busesFiltrados

  // Calcular posiciones en píxeles — sin log() aquí (causaba React error #301)
  const busPositions = busesParaMapa.flatMap(r => {
    const ll = getLatLng(r.estacion)
    if (!ll) return []
    let px = latLngToPx(ll[0], ll[1], mapCenter[0], mapCenter[1], mapZoom, mapW, mapH)
    const outOfBounds = px.x < -150 || px.x > mapW + 150 || px.y < -150 || px.y > mapH + 150
    if (outOfBounds) {
      px = { x: mapW / 2, y: mapH / 2 }
    }
    return [{ ...r, px, ll, outOfBounds }]
  })

  // Log de posiciones — en useEffect, nunca durante render
  useEffect(() => {
    log(`Estado — línea=${lineaFiltro} embedUrl=${embedUrl ? 'OK' : 'null (selecciona una línea)'} center=[${mapCenter.map(v=>v.toFixed(4)).join(',')}] z=${mapZoom} W=${Math.round(mapW)}px buses=${buses.length} posiciones=${busPositions.length}`, buses.length > 0 ? 'info' : 'warn')
    busPositions.forEach(r => {
      const inBounds = r.px.x >= -200 && r.px.x <= mapW + 200 && r.px.y >= -200 && r.px.y <= mapH + 200
      const rawLat = r.estacion?.latitud, rawLng = r.estacion?.longitud
      const usaGPS = !!(rawLat && rawLng && validarCoords(parseFloat(rawLat), parseFloat(rawLng)))
      const invalidCoords = !!(rawLat && rawLng && !validarCoords(parseFloat(rawLat), parseFloat(rawLng)))
      if (invalidCoords) log(`  ⚠ "${r.estacion?.nombre}" tiene coords INVÁLIDAS: lat=${rawLat} lng=${rawLng} — corrige en módulo Estaciones`, 'error')
      log(`  Bus ${r.bus?.numero_placa}: px=(${Math.round(r.px.x)},${Math.round(r.px.y)}) ll=[${r.ll?.map(v=>v.toFixed(5)).join(',')}] GPS=${usaGPS} visible=${inBounds}`, inBounds ? 'ok' : 'warn')
    })
    if (buses.length === 0) log('  → Sin recorridos registrados. Registra uno en el módulo Recorridos.', 'warn')
    if (buses.length > 0 && !lineaObj) log('  → Selecciona una línea en el filtro para ver el mapa.', 'warn')
  }, [buses.length, busPositions.length, lineaFiltro, mapW, mapZoom, embedUrl]) // eslint-disable-line

  return (
    <>
      <style>{`
        @keyframes livepulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.3;transform:scale(1.8)} }
      `}</style>

      <div className="flex flex-col gap-4 animate-fade-up" style={{ height: 'calc(100vh - 3rem)' }}>

        {/* ── Header ── */}
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <p className="font-display font-semibold uppercase tracking-widest text-xs" style={{ color: 'var(--accent-green)' }}>Módulo</p>
              <span style={{ background: 'rgba(34,197,94,0.15)', color: '#4ade80', border: '1px solid rgba(34,197,94,0.3)', fontSize: '0.5rem', padding: '2px 6px', borderRadius: 4, fontFamily: 'monospace', fontWeight: 700 }}>NUEVO</span>
            </div>
            <h1 className="page-title flex items-center gap-3">
              Recorridos en Vivo
              <span className="flex items-center gap-1.5">
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#22c55e', display: 'inline-block', animation: 'livepulse 1.8s infinite' }} />
                <span style={{ fontSize: '0.65rem', color: 'var(--accent-green)', fontFamily: 'monospace', fontWeight: 700 }}>EN VIVO</span>
              </span>
            </h1>
            <p className="page-subtitle">
              Mapa oficial de la línea (Google My Maps) · Bus pintado sobre el mapa · Actualiza en {countdown}s
            </p>
          </div>

          <div className="flex items-end gap-3 flex-wrap">
            <div>
              <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Línea</label>
              <select className="input-dark" value={lineaFiltro} onChange={e => setLineaFiltro(e.target.value)}>
                <option value="all">— Selecciona una línea —</option>
                {lineas.map(l => <option key={l.id} value={l.numero}>Línea {l.numero} — {l.nombre}</option>)}
              </select>
            </div>
            <div className="px-3 py-2 rounded text-xs" style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
              {lastUpdate?.toLocaleTimeString('es-GT') ?? '—'}
              {!loading && <span style={{ color: 'var(--text-subtle)', marginLeft: 8 }}>· {busesFiltrados.length} bus{busesFiltrados.length !== 1 ? 'es' : ''}</span>}
            </div>
          </div>
        </div>

        {/* ── Mapa + Panel ── */}
        <div className="flex gap-4 flex-1 min-h-0">

          {/* ── Contenedor del mapa ── */}
          <div
            ref={containerRef}
            className="flex-1 min-w-0 rounded-xl overflow-hidden"
            style={{ position: 'relative', border: '1px solid var(--bg-border)', background: 'var(--bg-surface)' }}
          >
            {/* Estado: selecciona una línea */}
            {!lineaObj && (
              <div style={{ position: 'absolute', inset: 0, zIndex: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12 }}>
                <div style={{ fontSize: '3rem' }}>🗺️</div>
                <p className="font-display font-semibold text-sm uppercase tracking-wide" style={{ color: 'var(--text-primary)' }}>Selecciona una línea</p>
                <p className="font-body text-xs" style={{ color: 'var(--text-muted)', maxWidth: 280, textAlign: 'center' }}>
                  Elige una línea para ver el mapa oficial de Google Maps con los buses en tiempo real
                </p>
              </div>
            )}

            {/* Spinner mientras carga */}
            {loading && lineaObj && (
              <div style={{ position: 'absolute', inset: 0, zIndex: 30, background: 'rgba(7,8,10,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ width: 32, height: 32, border: '3px solid #22c55e', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              </div>
            )}

            {/* iframe My Maps — solo cuando hay línea seleccionada */}
            {lineaObj && embedUrl && (
              <iframe
                key={lineaFiltro}
                src={embedUrl}
                width="100%"
                height="100%"
                style={{ border: 'none', display: 'block' }}
                allowFullScreen
                loading="eager"
                title={`Mapa Línea ${lineaObj.numero}`}
              />
            )}

            {/* ── Overlay de buses encima del iframe ── */}
            {lineaObj && embedUrl && (
              <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 100 }}>

                {/* Sin buses → aviso flotante */}
                {busPositions.length === 0 && !loading && (
                  <div style={{
                    position: 'absolute', top: 10, left: '50%', transform: 'translateX(-50%)',
                    background: 'rgba(7,8,10,0.9)', border: '1px solid rgba(245,158,11,0.5)',
                    borderRadius: 8, padding: '7px 14px',
                    color: '#fbbf24', fontSize: '0.7rem', fontFamily: 'monospace',
                    whiteSpace: 'nowrap', pointerEvents: 'none',
                  }}>
                    Sin buses en Línea {lineaFiltro} — registra un recorrido con esta línea asignada
                  </div>
                )}

                {/* Bus markers */}
                {busPositions.map(r => {
                  const { x, y } = r.px
                  if (x < -200 || x > mapW + 200 || y < -200 || y > mapH + 200) return null

                  const color   = LINE_COLORS[r.linea?.numero] || '#4ade80'
                  const hora    = r.hora_llegada ? new Date(r.hora_llegada).toLocaleTimeString('es-GT', { hour: '2-digit', minute: '2-digit' }) : '—'
                  const isHover = hoveredBus === r.bus_id

                  return (
                    <div
                      key={r.bus_id}
                      style={{
                        position: 'absolute',
                        left: x, top: y,
                        transform: 'translate(-44px, -70px)',
                        pointerEvents: 'auto',
                        cursor: 'pointer',
                        zIndex: isHover ? 200 : 100,
                      }}
                      onMouseEnter={() => setHoveredBus(r.bus_id)}
                      onMouseLeave={() => setHoveredBus(null)}
                    >
                      {r.outOfBounds && (
                      <div style={{
                        position: 'absolute', top: -22, left: '50%', transform: 'translateX(-50%)',
                        background: 'rgba(245,158,11,0.9)', color: '#07080a',
                        fontSize: '0.55rem', fontFamily: 'monospace', fontWeight: 700,
                        padding: '1px 6px', borderRadius: 3, whiteSpace: 'nowrap',
                      }}>
                        ⚠ coords aproximadas
                      </div>
                    )}
                    <div style={{
                        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
                        filter: 'drop-shadow(0 4px 14px rgba(0,0,0,0.9))',
                        transform: isHover ? 'scale(1.12)' : 'scale(1)',
                        transition: 'transform 0.15s ease',
                      }}>
                        {/* Placa */}
                        <div style={{
                          background: '#07080a', color: '#4ade80',
                          padding: '3px 9px', borderRadius: 5,
                          fontSize: 10, fontFamily: 'monospace', fontWeight: 700,
                          whiteSpace: 'nowrap',
                          border: '1.5px solid #22c55e',
                          boxShadow: '0 0 12px rgba(34,197,94,0.6)',
                        }}>
                          {r.bus?.numero_placa}
                        </div>

                        {/* Bus SVG */}
                        <div style={{ position: 'relative' }}>
                          <BusSVG />
                          <div style={{
                            position: 'absolute', top: -3, right: -3,
                            width: 9, height: 9, background: '#22c55e',
                            borderRadius: '50%', border: '1.5px solid #07080a',
                            animation: 'livepulse 1.8s infinite',
                          }} />
                        </div>
                      </div>

                      {/* Tooltip al hover */}
                      {isHover && (
                        <div style={{
                          position: 'absolute', top: 80, left: '50%',
                          transform: 'translateX(-50%)',
                          background: '#161b22', border: '1px solid #30363d',
                          borderRadius: 8, padding: '9px 13px',
                          fontSize: 11, fontFamily: 'monospace', color: '#e6edf3',
                          whiteSpace: 'nowrap', zIndex: 300,
                          boxShadow: '0 8px 24px rgba(0,0,0,0.9)',
                          pointerEvents: 'none',
                        }}>
                          <div style={{ color: '#4ade80', fontWeight: 700, fontSize: 13, marginBottom: 6, borderBottom: '1px solid #2a3a2a', paddingBottom: 4 }}>
                            {r.bus?.numero_placa}
                          </div>
                          <div style={{ marginBottom: 3 }}><b>Estación:</b> {r.estacion?.nombre ?? '—'}</div>
                          <div style={{ marginBottom: 3 }}><b>Zona:</b> {r.estacion?.zona ?? '—'}</div>
                          {r.linea?.numero
                            ? <div style={{ marginBottom: 3 }}><b>Línea:</b> {r.linea.numero}</div>
                            : <div style={{ marginBottom: 3, color: '#6b7280' }}><i>Sin línea</i></div>}
                          <div style={{ marginBottom: 3 }}><b>Pasajeros:</b> {r.pasajeros_registrados}</div>
                          <div style={{ color: '#6b7280', marginTop: 5, borderTop: '1px solid #2a3a2a', paddingTop: 4 }}>
                            <b>Hora:</b> {hora}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* ── Panel lateral ── */}
          <div className="w-56 flex-shrink-0 rounded-xl overflow-hidden flex flex-col"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}>

            <div className="px-4 py-3 flex-shrink-0"
              style={{ borderBottom: '1px solid var(--bg-border)', background: 'var(--bg-elevated)' }}>
              <p className="font-display text-xs uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Buses en Ruta</p>
              <p style={{ color: 'var(--text-subtle)', fontSize: '0.6rem', marginTop: 2 }}>Hover → resalta el bus en el mapa</p>
            </div>

            <div className="overflow-y-auto flex-1">
              {loading
                ? <div className="p-5 text-center" style={{ color: 'var(--text-subtle)', fontSize: '0.73rem' }}>Cargando…</div>
                : !lineaObj
                ? <div className="p-5 text-center" style={{ color: 'var(--text-subtle)', fontSize: '0.73rem' }}>Selecciona una línea</div>
                : busesFiltrados.length === 0
                ? <div className="p-5 text-center" style={{ color: 'var(--text-subtle)', fontSize: '0.73rem', lineHeight: 1.5 }}>
                    Sin buses.<br />Registra un recorrido con<br />Línea {lineaFiltro} asignada.
                  </div>
                : busesFiltrados.map(r => {
                    const color = LINE_COLORS[r.linea?.numero] || '#94a3b8'
                    const hora  = r.hora_llegada ? new Date(r.hora_llegada).toLocaleTimeString('es-GT', { hour: '2-digit', minute: '2-digit' }) : '—'
                    return (
                      <div key={r.bus_id}
                        className="px-4 py-3 cursor-pointer transition-all"
                        style={{ borderBottom: '1px solid var(--bg-border)', background: hoveredBus === r.bus_id ? 'var(--bg-elevated)' : 'transparent' }}
                        onMouseEnter={() => setHoveredBus(r.bus_id)}
                        onMouseLeave={() => setHoveredBus(null)}>
                        <div className="flex items-center justify-between mb-1">
                          <span style={{ color: '#4ade80', fontSize: '0.78rem', fontFamily: 'monospace', fontWeight: 700 }}>{r.bus?.numero_placa}</span>
                          {r.linea?.numero
                            ? <span className="badge" style={{ background: `${color}22`, color, border: `1px solid ${color}44`, fontSize: '0.55rem' }}>L{r.linea.numero}</span>
                            : <span style={{ color: 'var(--text-subtle)', fontSize: '0.6rem' }}>—</span>}
                        </div>
                        <p className="font-body text-xs truncate" style={{ color: 'var(--text-primary)' }}>{r.estacion?.nombre ?? '—'}</p>
                        <div className="flex justify-between mt-1">
                          <span style={{ color: 'var(--text-subtle)', fontSize: '0.6rem', fontFamily: 'monospace' }}>Z.{r.estacion?.zona} · {r.pasajeros_registrados} pax</span>
                          <span style={{ color: 'var(--text-subtle)', fontSize: '0.6rem', fontFamily: 'monospace' }}>{hora}</span>
                        </div>
                      </div>
                    )
                  })}
            </div>

            {lineaObj && (
              <div className="px-3 py-2 flex-shrink-0"
                style={{ borderTop: '1px solid var(--bg-border)', background: 'var(--bg-elevated)' }}>
                <a href={lineaObj.mapa_url} target="_blank" rel="noopener noreferrer"
                  className="block text-center font-display text-xs uppercase tracking-wide"
                  style={{ color: LINE_COLORS[lineaObj.numero] || 'var(--accent-amber)' }}>
                  Abrir mapa completo ↗
                </a>
              </div>
            )}
          </div>
        </div>

      </div>
      <style>{`@keyframes spin { to{transform:rotate(360deg)} }`}</style>
    </>
  )
}
