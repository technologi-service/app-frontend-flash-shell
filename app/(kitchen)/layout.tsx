export default function KitchenLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // forced dark mode: "dark" class on wrapper — Tailwind 4 class strategy
  // All KDS components will render in dark mode without media query dependency
  return (
    <div className="dark min-h-screen bg-zinc-950 text-zinc-50 font-sans">
      {children}
    </div>
  )
}
