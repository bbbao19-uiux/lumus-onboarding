import type { ReactNode } from "react"

export function Section({ id, title, note, children }: { id: string; title: string; note?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 flex flex-col gap-4">
      <div>
        <h2 className="heading-lg">{title}</h2>
        {note && <p className="text-secondary mt-1">{note}</p>}
      </div>
      {children}
    </section>
  )
}

export function Row({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      {label && <div className="text-tertiary text-xs uppercase tracking-wide">{label}</div>}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-default p-4">{children}</div>
    </div>
  )
}
