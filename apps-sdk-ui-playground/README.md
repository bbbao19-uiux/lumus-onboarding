# Apps SDK UI Playground

A local showcase for [`@openai/apps-sdk-ui`](https://github.com/openai/apps-sdk-ui) (v0.2.2), OpenAI's
design system for ChatGPT apps. It is independent of `lumus-app` and `lumi-ai-app` and shares no code
with them.

## Stack

Vite + React 19 + TypeScript (strict, `noUncheckedIndexedAccess`) + Tailwind CSS 4 (`@tailwindcss/vite`,
CSS-first, no `tailwind.config`). The library's own peer requirements are React 18/19 and Tailwind 4.

## Commands

```bash
npm --prefix apps-sdk-ui-playground run dev        # http://localhost:5180
npm --prefix apps-sdk-ui-playground run typecheck
npm --prefix apps-sdk-ui-playground run build      # static build in dist/, base=./
```

There is no test suite and no ESLint config; `typecheck` plus `build` is the gate.

## Structure

- `src/main.css` — the three imports the library requires (`tailwindcss`, `@openai/apps-sdk-ui/css`,
  and an `@source` for the package so its classes are generated).
- `src/main.tsx` — wraps the app in `AppsSDKUIProvider` (`linkComponent="a"` is a required prop).
- `src/App.tsx` — shell: sticky sidebar, anchor navigation, light/dark switch. Theme is applied as
  `data-theme` on `<html>`, which is the mechanism the library's CSS keys off.
- `src/sections/Basics.tsx` — Button, Badge, TextLink, Avatar, Tooltip.
- `src/sections/Forms.tsx` — Input, Textarea, Checkbox, Switch, RadioGroup, SegmentedControl, Select,
  Slider, TagInput.
- `src/sections/Feedback.tsx` — Alert, Indicator/LoadingDots/CircularProgress, ShimmerText,
  EmptyMessage, CodeBlock, Markdown.
- `src/sections/Icons.tsx` — searchable grid of every icon the package exports; click copies the import.
- `src/sections/Tokens.tsx` — every `--color-*` custom property found in the loaded stylesheets with its
  resolved value for the current theme, so it always matches the installed version.

## Notes

- Components are imported per path (`@openai/apps-sdk-ui/components/Button`), not from a root barrel.
- The package ships more components than its README lists (about 27); the pages above cover the ones
  that render without extra setup. `DatePicker`, `DateRangePicker`, `Menu`, `Popover`, `Image` and
  `Transition` are not demoed yet.
