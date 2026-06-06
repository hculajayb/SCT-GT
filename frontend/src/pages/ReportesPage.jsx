import { useState, useEffect } from 'react'
import LoadingSpinner from '../components/LoadingSpinner'
import { reportesAPI, lineasAPI } from '../services/api'

const TABS = [
  { key: 'estaciones', label: 'Estaciones' },
  { key: 'lineas',     label: 'Líneas'      },
  { key: 'buses',      label: 'Buses x Línea' },
  { key: 'pilotos',    label: 'Pilotos'     },
  { key: 'alertas',    label: 'Alertas Historial' },
]

// ─── Utilidad CSV ──────────────────────────────────────────────
function exportCSV(filename, headers, rows) {
  const escape = v => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = [headers.map(escape).join(','), ...rows.map(r => r.map(escape).join(','))].join('\r\n')
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}

// ─── Utilidad PDF ──────────────────────────────────────────────
function exportPDF(filename, title, subtitle, headers, rows, footerValues) {
  const { jsPDF } = window.jspdf
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })

  // Encabezado
  doc.setFillColor(15, 23, 42)
  doc.rect(0, 0, 297, 22, 'F')
  doc.setTextColor(245, 158, 11)
  doc.setFontSize(13)
  doc.setFont('helvetica', 'bold')
  doc.text('TRANSMETRO GUATEMALA', 14, 9)
  doc.setTextColor(160, 174, 192)
  doc.setFontSize(7)
  doc.setFont('helvetica', 'normal')
  doc.text('SISTEMA DE CONTROL — REPORTE OPERACIONAL', 14, 14)
  doc.setTextColor(100, 116, 139)
  doc.text(new Date().toLocaleString('es-GT'), 283, 9, { align: 'right' })

  // Título de sección
  doc.setTextColor(30, 41, 59)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.text(title, 14, 31)
  if (subtitle) {
    doc.setFontSize(8)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(100, 116, 139)
    doc.text(subtitle, 14, 36)
  }

  // Tabla
  doc.autoTable({
    startY: subtitle ? 40 : 35,
    head: [headers],
    body: rows.map(r => r.map(v => String(v ?? '—'))),
    foot: footerValues ? [footerValues.map(v => String(v ?? ''))] : undefined,
    styles: {
      fontSize: 7.5,
      cellPadding: { top: 2.5, right: 3, bottom: 2.5, left: 3 },
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [148, 163, 184],
      fontStyle: 'bold',
      fontSize: 6.5,
    },
    footStyles: {
      fillColor: [241, 245, 249],
      textColor: [245, 158, 11],
      fontStyle: 'bold',
      fontSize: 6.5,
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    rowPageBreak: 'auto',
  })

  // Pie de página
  const pageCount = doc.internal.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(6.5)
    doc.setTextColor(148, 163, 184)
    doc.text(`Página ${i} de ${pageCount}`, 283, doc.internal.pageSize.height - 5, { align: 'right' })
    doc.text('Transmetro Guatemala — Confidencial', 14, doc.internal.pageSize.height - 5)
  }

  doc.save(filename)
}

// ─── Subcomponentes de sección ────────────────────────────────
function SectionHeader({ titulo, count, onExport, onExportPDF }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <p className="font-display text-xs uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
        {titulo}
      </p>
      <div className="flex items-center gap-2">
        <span className="font-mono text-xs" style={{ color: 'var(--text-subtle)', fontFamily: '"JetBrains Mono", monospace' }}>
          {count} registros
        </span>
        {onExportPDF && (
          <button
            onClick={onExportPDF}
            className="btn-ghost"
            style={{ fontSize: '0.7rem', padding: '0.3rem 0.75rem', color: 'var(--accent-red)' }}
          >
            ↓ PDF
          </button>
        )}
        <button
          onClick={onExport}
          className="btn-ghost"
          style={{ fontSize: '0.7rem', padding: '0.3rem 0.75rem' }}
        >
          ↓ CSV
        </button>
      </div>
    </div>
  )
}

function TableWrapper({ children }) {
  return (
    <div className="rounded-lg overflow-hidden" style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">{children}</table>
      </div>
    </div>
  )
}

function THead({ cols }) {
  return (
    <thead>
      <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--bg-border)' }}>
        {cols.map(h => (
          <th key={h} className="text-left px-4 py-3 font-display font-semibold uppercase tracking-widest whitespace-nowrap" style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
            {h}
          </th>
        ))}
      </tr>
    </thead>
  )
}

function TRow({ children, accent }) {
  return (
    <tr
      style={{ borderBottom: '1px solid var(--bg-border)' }}
      onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-elevated)'}
      onMouseLeave={e => e.currentTarget.style.background = accent ?? 'transparent'}
    >
      {children}
    </tr>
  )
}

function TFoot({ cols, values }) {
  return (
    <tfoot>
      <tr style={{ background: 'var(--bg-elevated)', borderTop: '2px solid var(--bg-border)' }}>
        {cols.map((c, i) => (
          <td key={i} className="px-4 py-2 font-display font-semibold uppercase tracking-wide" style={{ fontSize: '0.65rem', color: 'var(--accent-amber)' }}>
            {values[i] ?? ''}
          </td>
        ))}
      </tr>
    </tfoot>
  )
}

// ─── Página principal ─────────────────────────────────────────
export default function ReportesPage() {
  const [tab, setTab]                         = useState('estaciones')
  const [dataEstaciones, setDataEstaciones]   = useState([])
  const [dataLineas, setDataLineas]           = useState([])
  const [dataBuses, setDataBuses]             = useState([])
  const [dataPilotos, setDataPilotos]         = useState([])
  const [dataAlertas, setDataAlertas]         = useState([])
  const [lineas, setLineas]                   = useState([])
  const [lineaSeleccionada, setLineaSeleccionada] = useState('')
  const [loading, setLoading]                 = useState(false)
  const [filtroAlerta, setFiltroAlerta]       = useState('todas') // todas | activas | resueltas

  useEffect(() => {
    lineasAPI.getAll().then(r => setLineas(r.data)).catch(console.error)
    loadTab('estaciones')
    loadTab('lineas')
    loadTab('pilotos')
    loadTab('alertas')
  }, [])

  const loadTab = async (t) => {
    setLoading(true)
    try {
      if (t === 'estaciones') { const r = await reportesAPI.estaciones(); setDataEstaciones(r.data) }
      if (t === 'lineas')     { const r = await reportesAPI.lineas();     setDataLineas(r.data)     }
      if (t === 'pilotos')    { const r = await reportesAPI.pilotos();    setDataPilotos(r.data)    }
      if (t === 'alertas')    { const r = await reportesAPI.alertas();    setDataAlertas(r.data)    }
    } catch {}
    setLoading(false)
  }

  const loadBuses = async (id) => {
    if (!id) return
    setLoading(true)
    try { const r = await reportesAPI.busesPorLinea(id); setDataBuses(r.data) } catch {}
    setLoading(false)
  }

  useEffect(() => { if (lineaSeleccionada) loadBuses(lineaSeleccionada) }, [lineaSeleccionada])

  // ── Datos filtrados de alertas ───────────────────────────────
  const alertasFiltradas = dataAlertas.filter(a => {
    if (filtroAlerta === 'activas')   return a.activa
    if (filtroAlerta === 'resueltas') return !a.activa
    return true
  })

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div>
        <p className="font-display font-semibold uppercase tracking-widest text-xs mb-1" style={{ color: 'var(--accent-amber)' }}>
          Análisis
        </p>
        <h1 className="page-title">Reportes del Sistema</h1>
        <p className="page-subtitle">Informes operacionales — Transmetro Guatemala</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-0 flex-wrap" style={{ borderBottom: '1px solid var(--bg-border)' }}>
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className="px-5 py-2.5 font-display font-medium uppercase tracking-wider text-xs transition-all duration-150"
            style={{
              color: tab === t.key ? 'var(--accent-amber)' : 'var(--text-muted)',
              borderBottom: tab === t.key ? '2px solid var(--accent-amber)' : '2px solid transparent',
              marginBottom: '-1px',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? <LoadingSpinner text="Cargando reporte..." /> : (
        <>
          {/* ── Estaciones ──────────────────────────────────────── */}
          {tab === 'estaciones' && (
            <div>
              <SectionHeader
                titulo="Estaciones — Líneas y Guardias"
                count={dataEstaciones.length}
                onExportPDF={() => exportPDF(
                  'reporte_estaciones.pdf',
                  'Reporte de Estaciones',
                  `Total: ${dataEstaciones.length} estaciones`,
                  ['Estación', 'Zona', 'Líneas', 'Capacidad', 'Guardias', 'Operador', 'Municipalidad'],
                  dataEstaciones.map(e => [
                    e.nombre, `Z.${e.zona}`,
                    e.lineas?.map(l => `L${l.numero}`).join(' / ') ?? '—',
                    e.capacidad_max_pasajeros,
                    e.total_guardias ?? 0,
                    e.operador_nombre ?? '—',
                    e.municipalidad_nombre ?? '—',
                  ]),
                  [
                    `Total: ${dataEstaciones.length}`, '', '',
                    dataEstaciones.reduce((s, e) => s + (e.capacidad_max_pasajeros || 0), 0),
                    dataEstaciones.reduce((s, e) => s + (e.total_guardias || 0), 0),
                    '', '',
                  ]
                )}
                onExport={() => exportCSV(
                  'reporte_estaciones.csv',
                  ['Estación', 'Zona', 'Líneas', 'Capacidad', 'Guardias', 'Operador', 'Municipalidad'],
                  dataEstaciones.map(e => [
                    e.nombre, `Z.${e.zona}`,
                    e.lineas?.map(l => `L${l.numero}`).join(' / ') ?? '—',
                    e.capacidad_max_pasajeros,
                    e.total_guardias ?? 0,
                    e.operador_nombre ?? '—',
                    e.municipalidad_nombre ?? '—',
                  ])
                )}
              />
              <TableWrapper>
                <THead cols={['Estación', 'Zona', 'Líneas', 'Capacidad', 'Guardias', 'Operador', 'Municipalidad']} />
                <tbody>
                  {dataEstaciones.map((est, i) => (
                    <TRow key={i}>
                      <td className="px-4 py-3 font-body font-medium" style={{ color: 'var(--text-primary)' }}>{est.nombre}</td>
                      <td className="px-4 py-3">
                        <span className="badge" style={{ background: 'rgba(6,182,212,0.1)', color: 'var(--accent-cyan)', border: '1px solid rgba(6,182,212,0.2)', fontSize: '0.6rem' }}>
                          Z.{est.zona}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {(est.lineas || []).map((l, li) => (
                            <span key={li} className="badge" style={{ background: 'rgba(245,158,11,0.1)', color: 'var(--accent-amber)', border: '1px solid rgba(245,158,11,0.2)', fontSize: '0.6rem' }}>
                              L{l.numero}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums" style={{ color: 'var(--text-primary)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8125rem' }}>
                        {est.capacidad_max_pasajeros}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-center" style={{ color: 'var(--text-primary)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8125rem' }}>
                        {est.total_guardias ?? 0}
                      </td>
                      <td className="px-4 py-3 font-body text-xs" style={{ color: 'var(--text-muted)' }}>{est.operador_nombre || '—'}</td>
                      <td className="px-4 py-3 font-body text-xs" style={{ color: 'var(--text-muted)' }}>{est.municipalidad_nombre || '—'}</td>
                    </TRow>
                  ))}
                </tbody>
                <TFoot
                  cols={['Estación', 'Zona', 'Líneas', 'Capacidad', 'Guardias', 'Operador', 'Municipalidad']}
                  values={[
                    `Total: ${dataEstaciones.length}`, '', '',
                    dataEstaciones.reduce((s, e) => s + (e.capacidad_max_pasajeros || 0), 0),
                    dataEstaciones.reduce((s, e) => s + (e.total_guardias || 0), 0),
                    '', '',
                  ]}
                />
              </TableWrapper>
            </div>
          )}

          {/* ── Líneas ──────────────────────────────────────────── */}
          {tab === 'lineas' && (
            <div>
              <SectionHeader
                titulo="Líneas — Buses y Distancias"
                count={dataLineas.length}
                onExportPDF={() => exportPDF(
                  'reporte_lineas.pdf',
                  'Reporte de Líneas',
                  `Total: ${dataLineas.length} líneas`,
                  ['#', 'Nombre', 'Origen', 'Destino', 'Distancia (km)', 'Estaciones', 'Buses', 'Activos', 'Estado'],
                  dataLineas.map(l => [
                    l.numero, l.nombre, l.origen, l.destino,
                    l.distancia_total_km ?? '—',
                    l.total_estaciones, l.total_buses, l.buses_activos,
                    l.activa ? 'Activa' : 'Inactiva',
                  ]),
                  [
                    `Total: ${dataLineas.length}`, '', '', '',
                    `${dataLineas.reduce((s, l) => s + parseFloat(l.distancia_total_km || 0), 0).toFixed(1)} km`,
                    dataLineas.reduce((s, l) => s + (l.total_estaciones || 0), 0),
                    dataLineas.reduce((s, l) => s + (l.total_buses || 0), 0),
                    dataLineas.reduce((s, l) => s + (l.buses_activos || 0), 0),
                    '',
                  ]
                )}
                onExport={() => exportCSV(
                  'reporte_lineas.csv',
                  ['#', 'Nombre', 'Origen', 'Destino', 'Distancia (km)', 'Estaciones', 'Buses', 'Buses Activos', 'Estado'],
                  dataLineas.map(l => [
                    l.numero, l.nombre, l.origen, l.destino,
                    l.distancia_total_km ?? '—',
                    l.total_estaciones, l.total_buses, l.buses_activos,
                    l.activa ? 'Activa' : 'Inactiva',
                  ])
                )}
              />
              <TableWrapper>
                <THead cols={['#', 'Nombre', 'Recorrido', 'Distancia', 'Est.', 'Buses', 'Activos', 'Estado']} />
                <tbody>
                  {dataLineas.map((linea, i) => (
                    <TRow key={i}>
                      <td className="px-4 py-3">
                        <span className="w-7 h-7 rounded flex items-center justify-center font-mono font-bold text-xs" style={{ background: 'rgba(245,158,11,0.12)', color: 'var(--accent-amber)', border: '1px solid rgba(245,158,11,0.2)', fontFamily: '"JetBrains Mono", monospace', display: 'inline-flex' }}>
                          {linea.numero}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-body font-medium" style={{ color: 'var(--text-primary)' }}>{linea.nombre}</td>
                      <td className="px-4 py-3 font-body text-xs max-w-[180px] truncate" style={{ color: 'var(--text-muted)' }}>{linea.origen} ↔ {linea.destino}</td>
                      <td className="px-4 py-3 font-mono tabular-nums" style={{ color: 'var(--text-primary)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8125rem' }}>{linea.distancia_total_km ?? '—'} km</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-center" style={{ color: 'var(--text-primary)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8125rem' }}>{linea.total_estaciones ?? 0}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-center" style={{ color: 'var(--text-primary)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8125rem' }}>{linea.total_buses ?? 0}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-center" style={{ color: 'var(--accent-green)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8125rem' }}>{linea.buses_activos ?? 0}</td>
                      <td className="px-4 py-3">
                        <span className="badge" style={linea.activa
                          ? { background: 'rgba(34,197,94,0.1)', color: 'var(--accent-green)', border: '1px solid rgba(34,197,94,0.2)', fontSize: '0.6rem' }
                          : { background: 'var(--bg-elevated)', color: 'var(--text-subtle)', border: '1px solid var(--bg-border)', fontSize: '0.6rem' }
                        }>{linea.activa ? 'Activa' : 'Inactiva'}</span>
                      </td>
                    </TRow>
                  ))}
                </tbody>
                <TFoot
                  cols={['#', 'Nombre', 'Recorrido', 'Distancia', 'Est.', 'Buses', 'Activos', 'Estado']}
                  values={[
                    `Total: ${dataLineas.length}`, '', '',
                    `${dataLineas.reduce((s, l) => s + parseFloat(l.distancia_total_km || 0), 0).toFixed(1)} km`,
                    dataLineas.reduce((s, l) => s + (l.total_estaciones || 0), 0),
                    dataLineas.reduce((s, l) => s + (l.total_buses || 0), 0),
                    dataLineas.reduce((s, l) => s + (l.buses_activos || 0), 0),
                    '',
                  ]}
                />
              </TableWrapper>
            </div>
          )}

          {/* ── Buses por Línea ─────────────────────────────────── */}
          {tab === 'buses' && (
            <div>
              <div className="flex items-center gap-4 mb-4 flex-wrap">
                <p className="font-display text-xs uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Buses por Línea</p>
                <select value={lineaSeleccionada} onChange={e => setLineaSeleccionada(e.target.value)} className="input-dark w-auto">
                  <option value="">Seleccionar línea…</option>
                  {lineas.map(l => <option key={l.id} value={l.id}>Línea {l.numero} — {l.nombre}</option>)}
                </select>
                {lineaSeleccionada && dataBuses.length > 0 && (() => {
                  const linea = lineas.find(l => l.id == lineaSeleccionada)
                  const headers = ['Placa', 'Modelo', 'Año', 'Capacidad', 'Pasajeros', 'Ocupación %', 'Estado', 'Parqueo', 'Piloto']
                  const rows = dataBuses.map(b => [
                    b.numero_placa, b.modelo, b.anio, b.capacidad_max_pasajeros,
                    b.pasajeros_actuales,
                    b.capacidad_max_pasajeros > 0 ? Math.round((b.pasajeros_actuales / b.capacidad_max_pasajeros) * 100) + '%' : '0%',
                    b.estado,
                    b.parqueo?.nombre ?? '—',
                    b.piloto ? `${b.piloto.nombres} ${b.piloto.apellidos}` : '—',
                  ])
                  const footer = [
                    `Total: ${dataBuses.length}`, '', '',
                    dataBuses.reduce((s, b) => s + (b.capacidad_max_pasajeros || 0), 0),
                    dataBuses.reduce((s, b) => s + (b.pasajeros_actuales || 0), 0),
                    '', '', '', '',
                  ]
                  return (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => exportPDF(
                          `reporte_buses_linea${linea?.numero}.pdf`,
                          `Reporte de Buses — Línea ${linea?.numero}`,
                          linea?.nombre ?? '',
                          headers, rows, footer
                        )}
                        className="btn-ghost"
                        style={{ fontSize: '0.7rem', padding: '0.3rem 0.75rem', color: 'var(--accent-red)' }}
                      >
                        ↓ PDF
                      </button>
                      <button
                        onClick={() => exportCSV(
                          `reporte_buses_linea${linea?.numero}.csv`,
                          headers,
                          dataBuses.map(b => [
                            b.numero_placa, b.modelo, b.anio, b.capacidad_max_pasajeros,
                            b.pasajeros_actuales,
                            b.capacidad_max_pasajeros > 0 ? Math.round((b.pasajeros_actuales / b.capacidad_max_pasajeros) * 100) : 0,
                            b.estado, b.parqueo?.nombre ?? '—',
                            b.piloto ? `${b.piloto.nombres} ${b.piloto.apellidos}` : '—',
                          ])
                        )}
                        className="btn-ghost"
                        style={{ fontSize: '0.7rem', padding: '0.3rem 0.75rem' }}
                      >
                        ↓ CSV
                      </button>
                    </div>
                  )
                })()}
              </div>
              {lineaSeleccionada && dataBuses.length > 0 && (
                <TableWrapper>
                  <THead cols={['Placa', 'Modelo', 'Año', 'Cap.', 'Pasajeros', 'Ocupación', 'Estado', 'Parqueo', 'Piloto']} />
                  <tbody>
                    {dataBuses.map((bus, i) => {
                      const pct = bus.capacidad_max_pasajeros > 0 ? Math.round((bus.pasajeros_actuales / bus.capacidad_max_pasajeros) * 100) : 0
                      const barColor = pct > 100 ? 'var(--accent-red)' : pct >= 75 ? 'var(--accent-amber)' : 'var(--accent-green)'
                      return (
                        <TRow key={i}>
                          <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-primary)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8125rem' }}>{bus.numero_placa}</td>
                          <td className="px-4 py-3 font-body" style={{ color: 'var(--text-muted)' }}>{bus.modelo}</td>
                          <td className="px-4 py-3 font-body" style={{ color: 'var(--text-muted)' }}>{bus.anio}</td>
                          <td className="px-4 py-3 font-mono tabular-nums" style={{ color: 'var(--text-primary)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8125rem' }}>{bus.capacidad_max_pasajeros}</td>
                          <td className="px-4 py-3 font-mono tabular-nums" style={{ color: 'var(--text-primary)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8125rem' }}>{bus.pasajeros_actuales}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <span className="font-mono tabular-nums text-xs" style={{ color: pct > 100 ? 'var(--accent-red)' : 'var(--text-muted)', fontFamily: '"JetBrains Mono", monospace' }}>{pct}%</span>
                              <div className="w-12 h-1 rounded-full overflow-hidden flex-shrink-0" style={{ background: 'var(--bg-border)' }}>
                                <div className="h-full rounded-full" style={{ width: `${Math.min(pct, 100)}%`, background: barColor }} />
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="badge" style={bus.estado === 'ACTIVO'
                              ? { background: 'rgba(34,197,94,0.1)', color: 'var(--accent-green)', border: '1px solid rgba(34,197,94,0.2)', fontSize: '0.6rem' }
                              : { background: 'var(--bg-elevated)', color: 'var(--text-subtle)', border: '1px solid var(--bg-border)', fontSize: '0.6rem' }
                            }>{bus.estado}</span>
                          </td>
                          <td className="px-4 py-3 font-body text-xs" style={{ color: 'var(--text-muted)' }}>{bus.parqueo?.nombre || '—'}</td>
                          <td className="px-4 py-3 font-body text-xs" style={{ color: 'var(--text-muted)' }}>
                            {bus.piloto ? `${bus.piloto.nombres} ${bus.piloto.apellidos}` : <span style={{ color: 'var(--text-subtle)' }}>Sin piloto</span>}
                          </td>
                        </TRow>
                      )
                    })}
                  </tbody>
                  <TFoot
                    cols={['Placa', 'Modelo', 'Año', 'Cap.', 'Pasajeros', 'Ocupación', 'Estado', 'Parqueo', 'Piloto']}
                    values={[
                      `Total: ${dataBuses.length}`, '', '',
                      dataBuses.reduce((s, b) => s + (b.capacidad_max_pasajeros || 0), 0),
                      dataBuses.reduce((s, b) => s + (b.pasajeros_actuales || 0), 0),
                      '', '', '', '',
                    ]}
                  />
                </TableWrapper>
              )}
              {lineaSeleccionada && dataBuses.length === 0 && !loading && (
                <div className="py-10 text-center">
                  <p className="font-display text-xs uppercase tracking-widest" style={{ color: 'var(--text-subtle)' }}>No hay buses asignados a esta línea</p>
                </div>
              )}
            </div>
          )}

          {/* ── Pilotos ─────────────────────────────────────────── */}
          {tab === 'pilotos' && (
            <div>
              <SectionHeader
                titulo="Pilotos — Estado y Asignaciones"
                count={dataPilotos.length}
                onExportPDF={() => exportPDF(
                  'reporte_pilotos.pdf',
                  'Reporte de Pilotos',
                  `Total: ${dataPilotos.length} pilotos | Activos: ${dataPilotos.filter(p => p.estado === 'ACTIVO').length} | Con bus: ${dataPilotos.filter(p => p.bus_placa).length}`,
                  ['Apellidos', 'Nombres', 'DPI', 'Estado', 'Bus', 'Línea', 'Nivel Educ.', 'Municipio'],
                  dataPilotos.map(p => [
                    p.apellidos, p.nombres, p.dpi, p.estado,
                    p.bus_placa ?? '—', p.linea_numero ? `L${p.linea_numero}` : '—',
                    p.nivel_educativo_max ?? '—', p.municipio ?? '—',
                  ]),
                  [
                    `Total: ${dataPilotos.length}`, '',
                    `Activos: ${dataPilotos.filter(p => p.estado === 'ACTIVO').length}`,
                    `Asignados: ${dataPilotos.filter(p => p.bus_placa).length}`,
                    '', '', '', '',
                  ]
                )}
                onExport={() => exportCSV(
                  'reporte_pilotos.csv',
                  ['Apellidos', 'Nombres', 'DPI', 'Estado', 'Bus Asignado', 'Línea', 'Nivel Educativo', 'Municipio'],
                  dataPilotos.map(p => [
                    p.apellidos, p.nombres, p.dpi, p.estado,
                    p.bus_placa ?? '—', p.linea_numero ? `L${p.linea_numero}` : '—',
                    p.nivel_educativo_max ?? '—', p.municipio ?? '—',
                  ])
                )}
              />
              <TableWrapper>
                <THead cols={['Piloto', 'DPI', 'Estado', 'Bus', 'Línea', 'Nivel Educ.', 'Municipio']} />
                <tbody>
                  {dataPilotos.map((p, i) => (
                    <TRow key={i}>
                      <td className="px-4 py-3 font-body font-medium" style={{ color: 'var(--text-primary)' }}>{p.apellidos}, {p.nombres}</td>
                      <td className="px-4 py-3" style={{ color: 'var(--text-muted)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.75rem' }}>{p.dpi}</td>
                      <td className="px-4 py-3">
                        <span className="badge" style={p.estado === 'ACTIVO'
                          ? { background: 'rgba(34,197,94,0.1)', color: 'var(--accent-green)', border: '1px solid rgba(34,197,94,0.2)', fontSize: '0.6rem' }
                          : { background: 'var(--bg-elevated)', color: 'var(--text-subtle)', border: '1px solid var(--bg-border)', fontSize: '0.6rem' }
                        }>{p.estado}</span>
                      </td>
                      <td className="px-4 py-3">
                        {p.bus_placa
                          ? <span className="badge" style={{ background: 'rgba(6,182,212,0.1)', color: 'var(--accent-cyan)', border: '1px solid rgba(6,182,212,0.2)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.7rem' }}>{p.bus_placa}</span>
                          : <span style={{ color: 'var(--text-subtle)', fontSize: '0.75rem' }}>Sin asignar</span>
                        }
                      </td>
                      <td className="px-4 py-3">
                        {p.linea_numero
                          ? <span className="badge" style={{ background: 'rgba(245,158,11,0.1)', color: 'var(--accent-amber)', border: '1px solid rgba(245,158,11,0.2)', fontSize: '0.6rem' }}>L{p.linea_numero}</span>
                          : <span style={{ color: 'var(--text-subtle)', fontSize: '0.75rem' }}>—</span>
                        }
                      </td>
                      <td className="px-4 py-3 font-body text-xs" style={{ color: 'var(--text-muted)' }}>{p.nivel_educativo_max ?? '—'}</td>
                      <td className="px-4 py-3 font-body text-xs" style={{ color: 'var(--text-muted)' }}>{p.municipio ?? '—'}</td>
                    </TRow>
                  ))}
                </tbody>
                <TFoot
                  cols={['Piloto', 'DPI', 'Estado', 'Bus', 'Línea', 'Nivel Educ.', 'Municipio']}
                  values={[
                    `Total: ${dataPilotos.length}`, '',
                    `Activos: ${dataPilotos.filter(p => p.estado === 'ACTIVO').length}`,
                    `Asignados: ${dataPilotos.filter(p => p.bus_placa).length}`,
                    '', '', '',
                  ]}
                />
              </TableWrapper>
            </div>
          )}

          {/* ── Alertas Historial ───────────────────────────────── */}
          {tab === 'alertas' && (
            <div>
              <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <p className="font-display text-xs uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                    Historial de Alertas
                  </p>
                  {/* Filtro */}
                  {['todas', 'activas', 'resueltas'].map(f => (
                    <button
                      key={f}
                      onClick={() => setFiltroAlerta(f)}
                      className="font-display text-xs uppercase tracking-wider px-3 py-1 rounded transition-all"
                      style={{
                        background: filtroAlerta === f ? 'var(--accent-dim)' : 'transparent',
                        color: filtroAlerta === f ? 'var(--accent)' : 'var(--text-subtle)',
                        border: filtroAlerta === f ? '1px solid var(--accent-border)' : '1px solid transparent',
                      }}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs" style={{ color: 'var(--text-subtle)', fontFamily: '"JetBrains Mono", monospace' }}>
                    {alertasFiltradas.length} registros
                  </span>
                  <button
                    onClick={() => {
                      const headers = ['Tipo', 'Bus', 'Estación', 'Mensaje', 'Estado', 'Fecha Creación', 'Fecha Resolución']
                      const rows = alertasFiltradas.map(a => [
                        a.tipo === 'SOBRECAPACIDAD' ? 'Sobrecapacidad' : 'Espera Extendida',
                        a.bus?.numero_placa ?? '—',
                        a.estacion?.nombre ?? '—',
                        a.mensaje,
                        a.activa ? 'Activa' : 'Resuelta',
                        new Date(a.creada_at).toLocaleString('es-GT'),
                        a.resuelta_at ? new Date(a.resuelta_at).toLocaleString('es-GT') : '—',
                      ])
                      const footer = [
                        `Total: ${alertasFiltradas.length}`, '', '', '',
                        `Activas: ${alertasFiltradas.filter(a => a.activa).length}`,
                        '', '',
                      ]
                      exportPDF(
                        'reporte_alertas.pdf',
                        'Historial de Alertas',
                        `Filtro: ${filtroAlerta.toUpperCase()} | Total: ${alertasFiltradas.length} registros`,
                        headers, rows, footer
                      )
                    }}
                    className="btn-ghost"
                    style={{ fontSize: '0.7rem', padding: '0.3rem 0.75rem', color: 'var(--accent-red)' }}
                  >
                    ↓ PDF
                  </button>
                  <button
                    onClick={() => exportCSV(
                      'reporte_alertas.csv',
                      ['Tipo', 'Bus', 'Estación', 'Mensaje', 'Estado', 'Fecha Creación', 'Fecha Resolución'],
                      alertasFiltradas.map(a => [
                        a.tipo, a.bus?.numero_placa ?? '—',
                        a.estacion?.nombre ?? '—',
                        a.mensaje,
                        a.activa ? 'Activa' : 'Resuelta',
                        new Date(a.creada_at).toLocaleString('es-GT'),
                        a.resuelta_at ? new Date(a.resuelta_at).toLocaleString('es-GT') : '—',
                      ])
                    )}
                    className="btn-ghost"
                    style={{ fontSize: '0.7rem', padding: '0.3rem 0.75rem' }}
                  >
                    ↓ CSV
                  </button>
                </div>
              </div>

              {/* Resumen contadores */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                {[
                  { label: 'Total',        value: dataAlertas.length,                                          accent: 'var(--text-muted)',   dim: 'var(--bg-elevated)',          border: 'var(--bg-border)'              },
                  { label: 'Activas',       value: dataAlertas.filter(a => a.activa).length,                   accent: 'var(--accent-red)',   dim: 'rgba(239,68,68,0.08)',        border: 'rgba(239,68,68,0.2)'           },
                  { label: 'Resueltas',     value: dataAlertas.filter(a => !a.activa).length,                  accent: 'var(--accent-green)', dim: 'rgba(34,197,94,0.08)',        border: 'rgba(34,197,94,0.2)'           },
                  { label: 'Sobrecapacidad',value: dataAlertas.filter(a => a.tipo === 'SOBRECAPACIDAD').length, accent: 'var(--accent-amber)', dim: 'rgba(245,158,11,0.08)',       border: 'rgba(245,158,11,0.2)'          },
                ].map(({ label, value, accent, dim, border }) => (
                  <div key={label} className="rounded-lg px-4 py-3 flex items-center gap-3" style={{ background: dim, border: `1px solid ${border}` }}>
                    <p className="font-mono tabular-nums" style={{ fontSize: '1.5rem', fontWeight: 500, color: accent, fontFamily: '"JetBrains Mono", monospace', lineHeight: 1 }}>{value}</p>
                    <p className="font-display font-semibold uppercase tracking-wide" style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{label}</p>
                  </div>
                ))}
              </div>

              <TableWrapper>
                <THead cols={['Tipo', 'Bus', 'Estación', 'Mensaje', 'Estado', 'Fecha', 'Resuelto']} />
                <tbody>
                  {alertasFiltradas.map(a => {
                    const isRed = a.tipo === 'SOBRECAPACIDAD'
                    return (
                      <TRow key={a.id} accent={isRed ? 'rgba(239,68,68,0.03)' : 'rgba(245,158,11,0.03)'}>
                        <td className="px-4 py-3">
                          <span className="badge" style={isRed
                            ? { background: 'rgba(239,68,68,0.1)', color: 'var(--accent-red)', border: '1px solid rgba(239,68,68,0.2)', fontSize: '0.6rem' }
                            : { background: 'rgba(245,158,11,0.1)', color: 'var(--accent-amber)', border: '1px solid rgba(245,158,11,0.2)', fontSize: '0.6rem' }
                          }>{isRed ? 'Sobrecapacidad' : 'Espera Ext.'}</span>
                        </td>
                        <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-primary)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8125rem' }}>
                          {a.bus?.numero_placa || `#${a.bus_id}`}
                        </td>
                        <td className="px-4 py-3 font-body text-xs" style={{ color: 'var(--text-muted)' }}>
                          {a.estacion?.nombre ?? <span style={{ color: 'var(--text-subtle)' }}>—</span>}
                        </td>
                        <td className="px-4 py-3 font-body text-xs max-w-xs truncate" style={{ color: 'var(--text-primary)' }} title={a.mensaje}>
                          {a.mensaje}
                        </td>
                        <td className="px-4 py-3">
                          <span className="badge" style={a.activa
                            ? { background: 'rgba(239,68,68,0.1)', color: 'var(--accent-red)', border: '1px solid rgba(239,68,68,0.2)', fontSize: '0.6rem' }
                            : { background: 'rgba(34,197,94,0.1)', color: 'var(--accent-green)', border: '1px solid rgba(34,197,94,0.2)', fontSize: '0.6rem' }
                          }>{a.activa ? 'Activa' : 'Resuelta'}</span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap" style={{ color: 'var(--text-muted)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.7rem' }}>
                          {new Date(a.creada_at).toLocaleString('es-GT')}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap" style={{ color: 'var(--text-subtle)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.7rem' }}>
                          {a.resuelta_at ? new Date(a.resuelta_at).toLocaleString('es-GT') : <span>—</span>}
                        </td>
                      </TRow>
                    )
                  })}
                </tbody>
              </TableWrapper>
            </div>
          )}
        </>
      )}
    </div>
  )
}
