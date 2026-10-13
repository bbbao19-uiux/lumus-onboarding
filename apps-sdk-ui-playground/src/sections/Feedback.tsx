import { Alert } from "@openai/apps-sdk-ui/components/Alert"
import { Button } from "@openai/apps-sdk-ui/components/Button"
import { EmptyMessage } from "@openai/apps-sdk-ui/components/EmptyMessage"
import { LoadingDots, LoadingIndicator, CircularProgress } from "@openai/apps-sdk-ui/components/Indicator"
import { ShimmerText } from "@openai/apps-sdk-ui/components/ShimmerText"
import { CodeBlock } from "@openai/apps-sdk-ui/components/CodeBlock"
import { Markdown } from "@openai/apps-sdk-ui/components/Markdown"
import { Calendar } from "@openai/apps-sdk-ui/components/Icon"
import { Row, Section } from "../Demo"

const alertColors = ["primary", "info", "success", "discovery", "caution", "warning", "danger"] as const
const codeSample = 'import { Button } from "@openai/apps-sdk-ui/components/Button"\n\n<Button color="primary">Hello</Button>'
const markdownSample = "### Markdown\n\nSupports **bold**, `code` and lists:\n\n- one\n- two"

export function Feedback() {
  return (
    <>
      <Section id="alert" title="Alert">
        {(["soft", "outline", "solid"] as const).map((variant) => (
          <div key={variant} className="flex flex-col gap-2">
            <div className="text-tertiary text-xs uppercase tracking-wide">variant="{variant}"</div>
            {alertColors.map((color) => (
              <Alert key={color} color={color} variant={variant} title={color} description="Description text for the alert." />
            ))}
          </div>
        ))}
        <Alert color="info" title="With actions" description="Actions placed at the end." actions={<Button color="info" size="sm">Undo</Button>} />
      </Section>

      <Section id="indicator" title="Indicators & ShimmerText">
        <Row>
          <LoadingIndicator />
          <LoadingIndicator size={32} />
          <LoadingDots />
          <CircularProgress progress={65} size={28} />
          <ShimmerText>Thinking…</ShimmerText>
        </Row>
      </Section>

      <Section id="empty" title="EmptyMessage">
        <div className="rounded-2xl border border-default p-6">
          <EmptyMessage fill="none">
            <EmptyMessage.Icon><Calendar /></EmptyMessage.Icon>
            <EmptyMessage.Title>Nothing scheduled</EmptyMessage.Title>
            <EmptyMessage.Description>Create an event to get started.</EmptyMessage.Description>
            <EmptyMessage.ActionRow><Button color="primary">New event</Button></EmptyMessage.ActionRow>
          </EmptyMessage>
        </div>
      </Section>

      <Section id="content" title="CodeBlock & Markdown">
        <CodeBlock language="tsx">{codeSample}</CodeBlock>
        <div className="rounded-2xl border border-default p-4">
          <Markdown>{markdownSample}</Markdown>
        </div>
      </Section>
    </>
  )
}
