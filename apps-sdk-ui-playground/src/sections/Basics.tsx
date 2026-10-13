import { useState } from "react"
import { Button, ButtonLink, CopyButton } from "@openai/apps-sdk-ui/components/Button"
import { Badge } from "@openai/apps-sdk-ui/components/Badge"
import { TextLink } from "@openai/apps-sdk-ui/components/TextLink"
import { Avatar } from "@openai/apps-sdk-ui/components/Avatar"
import { Tooltip } from "@openai/apps-sdk-ui/components/Tooltip"
import { Calendar } from "@openai/apps-sdk-ui/components/Icon"
import { Row, Section } from "../Demo"

const buttonColors = ["primary", "secondary", "danger", "success", "info", "discovery", "caution", "warning"] as const
const buttonVariants = ["solid", "soft", "outline", "ghost"] as const
const badgeColors = ["secondary", "success", "danger", "warning", "info", "discovery"] as const
const badgeVariants = ["solid", "soft", "outline"] as const
const sizes = ["3xs", "2xs", "xs", "sm", "md", "lg", "xl", "2xl", "3xl"] as const

export function Basics() {
  const [loading, setLoading] = useState(false)
  const [pill, setPill] = useState(true)
  return (
    <>
      <Section id="button" title="Button" note="color × variant, sizes, states.">
        {buttonVariants.map((variant) => (
          <Row key={variant} label={`variant="${variant}"`}>
            {buttonColors.map((color) => (
              <Button key={color} color={color} variant={variant} pill={pill}>
                {color}
              </Button>
            ))}
          </Row>
        ))}
        <Row label="size">
          {sizes.map((size) => (
            <Button key={size} color="primary" size={size}>
              {size}
            </Button>
          ))}
        </Row>
        <Row label="states">
          <Button color="primary" disabled>disabled</Button>
          <Button color="primary" selected variant="soft">selected</Button>
          <Button
            color="primary"
            loading={loading}
            onClick={() => {
              setLoading(true)
              setTimeout(() => setLoading(false), 1500)
            }}
          >
            click to load
          </Button>
          <Button color="secondary" uniform aria-label="Calendar"><Calendar /></Button>
          <Button color="secondary" onClick={() => setPill((p) => !p)}>toggle pill ({String(pill)})</Button>
          <ButtonLink color="primary" href="https://openai.github.io/apps-sdk-ui/" target="_blank">ButtonLink</ButtonLink>
          <CopyButton color="secondary" copyValue="npm install @openai/apps-sdk-ui" />
        </Row>
        <Row label="block">
          <Button color="primary" block>block button</Button>
        </Row>
      </Section>

      <Section id="badge" title="Badge">
        {badgeVariants.map((variant) => (
          <Row key={variant} label={`variant="${variant}"`}>
            {badgeColors.map((color) => (
              <Badge key={color} color={color} variant={variant}>{color}</Badge>
            ))}
          </Row>
        ))}
        <Row label="size">
          <Badge size="sm">sm</Badge>
          <Badge size="md">md</Badge>
          <Badge size="lg">lg</Badge>
          <Badge pill={false}>not pill</Badge>
        </Row>
      </Section>

      <Section id="textlink" title="TextLink">
        <Row>
          <TextLink href="https://openai.com" target="_blank">default</TextLink>
          <TextLink href="https://openai.com" target="_blank" primary>primary</TextLink>
          <TextLink href="https://openai.com" target="_blank" underline>underline</TextLink>
        </Row>
      </Section>

      <Section id="avatar" title="Avatar">
        <Row>
          <Avatar name="Ada Lovelace" size={40} />
          <Avatar name="Grace Hopper" size={40} color="discovery" />
          <Avatar name="Alan Turing" size={40} color="success" variant="solid" />
          <Avatar Icon={Calendar} size={40} />
          <Avatar overflowCount={5} size={40} />
        </Row>
      </Section>

      <Section id="tooltip" title="Tooltip">
        <Row>
          {(["top", "right", "bottom", "left"] as const).map((side) => (
            <Tooltip key={side} content={`Tooltip on ${side}`} side={side}>
              <Button color="secondary" variant="outline">{side}</Button>
            </Tooltip>
          ))}
        </Row>
      </Section>
    </>
  )
}
