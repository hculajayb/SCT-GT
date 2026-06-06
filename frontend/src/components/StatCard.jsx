const colorMap = {
  blue:   { accent: 'var(--accent-cyan)',   dim: 'var(--accent-cyan-dim)',  border: 'rgba(6,182,212,0.25)'  },
  green:  { accent: 'var(--accent-green)',  dim: 'var(--accent-green-dim)', border: 'rgba(34,197,94,0.25)'  },
  yellow: { accent: 'var(--accent-amber)',  dim: 'var(--accent-amber-dim)', border: 'var(--accent-border)'  },
  red:    { accent: 'var(--accent-red)',    dim: 'var(--accent-red-dim)',   border: 'rgba(239,68,68,0.25)'  },
  purple: { accent: '#a78bfa',              dim: 'rgba(167,139,250,0.1)',   border: 'rgba(167,139,250,0.25)'},
  teal:   { accent: '#2dd4bf',              dim: 'rgba(45,212,191,0.1)',    border: 'rgba(45,212,191,0.25)' },
  amber:  { accent: 'var(--accent-amber)',  dim: 'var(--accent-amber-dim)', border: 'var(--accent-border)'  },
}

export default function StatCard({ title, value, icon, color = 'blue', subtitle }) {
  const c = colorMap[color] || colorMap.blue

  return (
    <div
      className="relative overflow-hidden rounded-lg p-5 flex flex-col gap-3 animate-fade-up"
      style={{
        background: 'var(--bg-surface)',
        border: `1px solid ${c.border}`,
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {/* Glow spot */}
      <div
        className="absolute -top-4 -right-4 w-20 h-20 rounded-full blur-2xl opacity-30 pointer-events-none"
        style={{ background: c.accent }}
      />

      {/* Top row: icon + accent bar */}
      <div className="flex items-center justify-between">
        <div
          className="w-9 h-9 rounded flex items-center justify-center text-lg flex-shrink-0"
          style={{ background: c.dim, border: `1px solid ${c.border}` }}
        >
          {icon}
        </div>
        <div
          className="h-1 w-12 rounded-full opacity-60"
          style={{ background: c.accent }}
        />
      </div>

      {/* Value */}
      <div>
        <p
          className="tabular-nums leading-none"
          style={{
            fontSize: '2rem',
            fontWeight: 500,
            color: c.accent,
            fontFamily: '"JetBrains Mono", monospace',
          }}
        >
          {value ?? '—'}
        </p>
        <p
          className="font-display font-semibold uppercase tracking-wide mt-1"
          style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}
        >
          {title}
        </p>
        {subtitle && (
          <p
            className="font-body mt-0.5"
            style={{ fontSize: '0.7rem', color: 'var(--text-subtle)' }}
          >
            {subtitle}
          </p>
        )}
      </div>
    </div>
  )
}
