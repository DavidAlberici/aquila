# Aquila Slice: `<slice_name>`

## Metadata
- **Slice Name:** `<slice_name>`
- **Parent:** `<null | aquila-slice-parent_name.md>`
- **Children:** `<none | aquila-slice-child_a.md, aquila-slice-child_b.md>`
- **Allowed Slice Interactions:** `<Explicit family scope: ONLY Parent (<parent>), direct Children (<children>), and Siblings under <parent> via public index.ts interfaces>`
- **5-Letter DB Prefix:** `<xxxxx_>`
- **Libraries Used:** `<null | aquila-library-xxx.md>`

## Agent Policy
- **Preset:** `fully-automated` <!-- Options: fully-automated | migration-gated | plan-gated | locked -->
- **Custom Instructions:**
  - `<Optional plain-English constraints tailored to this slice's domain, or "None (default preset rules apply).">`

## 1. Domain & Semantic Intent
<1-paragraph intentional description of what this black-box slice owns and why it exists.>

## 2. Capabilities

### 2.1. <Capability Title>
<Plain intentional description covering the happy path and access rules. Detailed spec: `capabilities/<capability_slug>.md`.>

#### Slice Relations
- `<None (local slice code) | Delegates to child slice aquila-slice-xxx.md [Policy: ...] | Calls sibling slice aquila-slice-yyy.md interface>`

#### Other Requirements
- <Key business constraint 1>
- <Key business constraint 2>

#### Interface Summary
1. `<ExportedComponentOrFunction>`: <1-sentence description of what is publicly exported in `index.ts` for host glue or allowed family slices. Omit internal-only functions.>
