import { useEffect, useState } from "react"
import { SegmentedControl } from "@openai/apps-sdk-ui/components/SegmentedControl"
import { Badge } from "@openai/apps-sdk-ui/components/Badge"
import { TextLink } from "@openai/apps-sdk-ui/components/TextLink"
import { Basics } from "./sections/Basics"
import { Forms } from "./sections/Forms"
import { Feedback } from "./sections/Feedback"
import { Icons } from "./sections/Icons"
import { Tokens } from "./sections/Tokens"

type Theme = "light" | "dark"

const nav = [
  { id: "button", label: "Button" },
  { id: "badge", label: "Badge" },
  { id: "textlink", label: "TextLink" },
  { id: "avatar", label: "Avatar" },
  { id: "tooltip", label: "Tooltip" },
  { id: "input", label: "Input & Textarea" },
  { id: "toggles", label: "Checkbox / Switch / Radio" },
  { id: "select", label: "Select / Slider / Tags" },
  { id: "alert", label: "Alert" },
  { id: "indicator", label: "Indicators" },
  { id: "empty", label: "EmptyMessage" },
  { id: "content", label: "CodeBlock / Markdown" },
  { id: "icons", label: "Icons" },
  { id: "tokens", label: "Color tokens" },
]

function initialTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

export function App() {
  const [theme, setTheme] = useState<Theme>(initialTheme)

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme)
  }, [theme])

  return (
    <div className="flex min-h-screen bg-surface text-default">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-4 overflow-y-auto border-r border-default p-4 md:flex">
        <div>
          <div className="heading-sm">Apps SDK UI</div>
          <div className="mt-1 flex items-center gap-2">
            <Badge color="info" variant="soft" size="sm">v0.2.2</Badge>
            <TextLink href="https://github.com/openai/apps-sdk-ui" target="_blank" className="text-xs">GitHub</TextLink>
          </div>
        </div>
        <SegmentedControl aria-label="Theme" value={theme} onChange={(v) => setTheme(v as Theme)} block>
          <SegmentedControl.Option value="light">Light</SegmentedControl.Option>
          <SegmentedControl.Option value="dark">Dark</SegmentedControl.Option>
        </SegmentedControl>
        <nav className="flex flex-col gap-1">
          {nav.map((item) => (
            <a key={item.id} href={`#${item.id}`} className="rounded-lg px-2 py-1.5 text-sm text-secondary hover:bg-surface-secondary">
              {item.label}
            </a>
          ))}
        </nav>
      </aside>
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-12 p-6 pb-24">
        <header className="md:hidden">
          <SegmentedControl aria-label="Theme" value={theme} onChange={(v) => setTheme(v as Theme)}>
            <SegmentedControl.Option value="light">Light</SegmentedControl.Option>
            <SegmentedControl.Option value="dark">Dark</SegmentedControl.Option>
          </SegmentedControl>
        </header>
        <Basics />
        <Forms />
        <Feedback />
        <Icons />
        <Tokens theme={theme} />
      </main>
    </div>
  )
}
