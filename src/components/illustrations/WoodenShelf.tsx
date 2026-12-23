export function WoodenShelf() {
  return (
    <div
      className="absolute inset-x-0 bottom-0 h-6 rounded-b-3xl shadow-[0_6px_12px_rgba(18,20,26,0.22)]"
      style={{
        background: 'linear-gradient(to bottom, var(--shelf-ledge-from), var(--shelf-ledge-to))',
      }}
    >
      <div className="h-1.5 w-full bg-white/15" />
    </div>
  )
}
