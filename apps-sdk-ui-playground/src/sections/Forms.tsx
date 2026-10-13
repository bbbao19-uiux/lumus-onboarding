import { useState } from "react"
import { Input } from "@openai/apps-sdk-ui/components/Input"
import { Textarea } from "@openai/apps-sdk-ui/components/Textarea"
import { Checkbox } from "@openai/apps-sdk-ui/components/Checkbox"
import { Switch } from "@openai/apps-sdk-ui/components/Switch"
import { RadioGroup } from "@openai/apps-sdk-ui/components/RadioGroup"
import { SegmentedControl } from "@openai/apps-sdk-ui/components/SegmentedControl"
import { Select } from "@openai/apps-sdk-ui/components/Select"
import { Slider } from "@openai/apps-sdk-ui/components/Slider"
import { TagInput, type Tag } from "@openai/apps-sdk-ui/components/TagInput"
import { Calendar } from "@openai/apps-sdk-ui/components/Icon"
import { Row, Section } from "../Demo"

const options = [
  { value: "gpt", label: "GPT" },
  { value: "codex", label: "Codex" },
  { value: "sora", label: "Sora", description: "Video" },
  { value: "dalle", label: "DALL-E", disabled: true },
]

export function Forms() {
  const [seg, setSeg] = useState("week")
  const [radio, setRadio] = useState("a")
  const [sel, setSel] = useState("gpt")
  const [slider, setSlider] = useState(40)
  const [tags, setTags] = useState<Tag[]>([{ value: "react", valid: true }, { value: "tailwind", valid: true }])
  const [checked, setChecked] = useState(true)
  const [on, setOn] = useState(true)
  return (
    <>
      <Section id="input" title="Input & Textarea">
        <Row label="Input">
          <Input placeholder="outline" />
          <Input variant="soft" placeholder="soft" />
          <Input placeholder="invalid" invalid />
          <Input placeholder="disabled" disabled />
          <Input placeholder="with adornment" startAdornment={<Calendar className="size-4" />} />
          <Input size="xl" pill placeholder="xl pill" />
        </Row>
        <Row label="Textarea">
          <Textarea placeholder="Write something…" rows={3} />
        </Row>
      </Section>

      <Section id="toggles" title="Checkbox, Switch, Radio, Segmented">
        <Row label="Checkbox / Switch">
          <Checkbox label="Checked" checked={checked} onCheckedChange={setChecked} />
          <Checkbox label="Indeterminate" checked="indeterminate" />
          <Checkbox label="Disabled" disabled />
          <Switch label="Switch" checked={on} onCheckedChange={setOn} />
          <Switch label="Disabled" disabled />
        </Row>
        <Row label="RadioGroup">
          <RadioGroup aria-label="demo" value={radio} onChange={setRadio} direction="row">
            <RadioGroup.Item value="a">Option A</RadioGroup.Item>
            <RadioGroup.Item value="b">Option B</RadioGroup.Item>
            <RadioGroup.Item value="c">Option C</RadioGroup.Item>
          </RadioGroup>
        </Row>
        <Row label="SegmentedControl">
          <SegmentedControl aria-label="range" value={seg} onChange={setSeg}>
            <SegmentedControl.Option value="day">Day</SegmentedControl.Option>
            <SegmentedControl.Option value="week">Week</SegmentedControl.Option>
            <SegmentedControl.Option value="month">Month</SegmentedControl.Option>
          </SegmentedControl>
        </Row>
      </Section>

      <Section id="select" title="Select, Slider, TagInput">
        <Row label="Select">
          <Select options={options} value={sel} onChange={(o) => setSel(o.value)} />
        </Row>
        <Row label="Slider">
          <div className="w-72">
            <Slider value={slider} min={0} max={100} step={1} unit="%" onChange={setSlider} label="Volume" />
          </div>
        </Row>
        <Row label="TagInput">
          <div className="w-80">
            <TagInput value={tags} onChange={setTags} placeholder="Add tag" />
          </div>
        </Row>
      </Section>
    </>
  )
}
