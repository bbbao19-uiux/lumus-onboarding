import { useEffect, useMemo, useState } from "react"
import { Input } from "@openai/apps-sdk-ui/components/Input"
import { Section } from "../Demo"

// Collects every `--color-*` custom property declared by the loaded stylesheets, so the list
// always matches the installed package version instead of a hand-maintained copy.
function collectColorTokens(): string[] {
  const names = new Set<string>()
  const visit = (rules: CSSRuleList) => {
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSStyleRule) {
        for (const prop of Array.from(rule.style)) if (prop.startsWith("--color-")) names.add(prop)
      }
      if ("cssRules" in rule) visit((rule as CSSGroupingRule).cssRules)
    }
  }
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      visit(sheet.cssRules)
    } catch {
      // cross-origin sheet, skip
    }
  }
  return [...names].sort()
}

export function Tokens({ theme }: { theme: string }) {
  const [tokens, setTokens] = useState<string[]>([])
  const [query, setQuery] = useState("")
  const [values, setValues] = useState<Record<string, string>>({})

  useEffect(() => setTokens(collectColorTokens()), [])

  useEffect(() => {
    const style = getComputedStyle(document.documentElement)
    setValues(Object.fromEntries(tokens.map((t) => [t, style.getPropertyValue(t).trim()])))
  }, [tokens, theme])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? tokens.filter((t) => t.includes(q)) : tokens
  }, [tokens, query])

  return (
    <Section id="tokens" title={`Color tokens (${tokens.length})`} note={`Resolved values in the ${theme} theme. Click a row to copy the var().`}>
      <div className="max-w-sm">
        <Input placeholder="Filter, e.g. background-primary" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-2">
        {shown.map((token) => (
          <button
            key={token}
            type="button"
            onClick={() => void navigator.clipboard?.writeText(`var(${token})`)}
            className="flex items-center gap-3 rounded-xl border border-default p-2 text-left hover:bg-surface-secondary"
          >
            <span className="size-8 shrink-0 rounded-lg border border-default" style={{ background: `var(${token})` }} />
            <span className="min-w-0">
              <span className="block truncate text-xs">{token.replace("--color-", "")}</span>
              <span className="block truncate text-xs text-tertiary">{values[token]}</span>
            </span>
          </button>
        ))}
      </div>
    </Section>
  )
}
