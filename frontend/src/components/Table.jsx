// Tabla reutilizable con configuración de columnas
// columns: [{ header: string, accessor: string | fn(row) }]
export default function DataTable({ columns, data, emptyMessage = 'Sin datos' }) {
  if (!data || data.length === 0) {
    return (
      <div
        className="rounded-lg p-10 text-center"
        style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}
      >
        <p className="font-display text-sm uppercase tracking-wider" style={{ color: 'var(--text-subtle)' }}>
          {emptyMessage}
        </p>
      </div>
    )
  }

  return (
    <div
      className="rounded-lg overflow-hidden"
      style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--bg-border)' }}>
              {columns.map((col, i) => (
                <th
                  key={i}
                  className="text-left px-4 py-3 font-display font-semibold uppercase tracking-widest whitespace-nowrap"
                  style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, ri) => (
              <tr
                key={ri}
                className="transition-colors duration-100"
                style={{ borderBottom: '1px solid var(--bg-border)' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-elevated)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                {columns.map((col, ci) => (
                  <td
                    key={ci}
                    className="px-4 py-3 font-body"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {typeof col.accessor === 'function'
                      ? col.accessor(row)
                      : row[col.accessor]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
