import { useMemo, useState, type ComponentType, type SVGProps } from "react"
import * as IconModule from "@openai/apps-sdk-ui/components/Icon"
import { Input } from "@openai/apps-sdk-ui/components/Input"
import { Section } from "../Demo"

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>

const icons = Object.entries(IconModule as Record<string, unknown>)
  .filter((entry): entry is [string, IconComponent] => typeof entry[1] === "function" || typeof entry[1] === "object")
  .sort(([a], [b]) => a.localeCompare(b))

export function Icons() {
  const [query, setQuery] = useState("")
  const [copied, setCopied] = useState<string | null>(null)
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? icons.filter(([name]) => name.toLowerCase().includes(q)) : icons
  }, [query])

  const copy = (name: string) => {
    void navigator.clipboard?.writeText(`import { ${name} } from "@openai/apps-sdk-ui/components/Icon"`)
    setCopied(name)
    setTimeout(() => setCopied((c) => (c === name ? null : c)), 1200)
  }

  return (
    <Section id="icons" title={`Icons (${icons.length})`} note="Click an icon to copy its import line.">
      <div className="max-w-sm">
        <Input placeholder="Search icons…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-2">
        {shown.map(([name, Icon]) => (
          <button
            key={name}
            type="button"
            onClick={() => copy(name)}
            className="flex flex-col items-center gap-2 rounded-xl border border-default p-3 hover:bg-surface-secondary"
          >
            <Icon className="size-6" />
            <span className="text-xs text-secondary break-all text-center">{copied === name ? "copied" : name}</span>
          </button>
        ))}
      </div>
      {shown.length === 0 && <p className="text-secondary">No icons match.</p>}
    </Section>
  )
}
