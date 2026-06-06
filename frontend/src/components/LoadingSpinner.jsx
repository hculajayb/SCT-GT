export default function LoadingSpinner({ text = 'Cargando...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="relative w-10 h-10">
        <div
          className="absolute inset-0 rounded-full border-2 border-t-transparent animate-spin"
          style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }}
        />
        <div
          className="absolute inset-1.5 rounded-full border-2 border-b-transparent animate-spin"
          style={{
            borderColor: 'var(--accent-cyan)',
            borderBottomColor: 'transparent',
            animationDirection: 'reverse',
            animationDuration: '0.8s',
          }}
        />
      </div>
      <p
        className="font-display font-medium uppercase tracking-widest"
        style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}
      >
        {text}
      </p>
    </div>
  )
}
