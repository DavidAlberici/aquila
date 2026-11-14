# Capability Spec: <Capability Title>

- **Parent Slice:** `aquila-slice-<slice_name>.md`
- **Capability:** `2.X. <Capability Title>`
- **5-Letter DB Prefix:** `<xxxxx_>`
- **Slice Relations:** `<None (local slice code) | Delegates to child slice aquila-slice-xxx.md | Consumes sibling slice aquila-slice-yyy.md>`

---

## 1. Capability Flow & Payload
- **Input / Trigger:** <Detailed input payload, DTO shape, and validation rules>
- **Execution Flow:** <Step-by-step intentional logic right above executable code>
- **Cross-Slice Interface Calls (if any):** <Exact exported function/component consumed from allowed family slice>
- **Output / Side Effects:** <Return shape and external side-effects>

---

## 2. Database Schema (`<xxxxx_>`)
All tables owned by `<slice_name>` are prefixed with `<xxxxx_>` and contain no cross-slice foreign keys or joins.

### Table: `<xxxxx_><table_name>`
<Table purpose>

| Column | Type | Nullable | Description |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | No | Primary key |

---

## 3. Public Interface & Host Glue Notes
- **Exposed Slice Export (`aquila-slices/<slice_name>/index.ts`):**
  - `<ExportedComponentOrFunction>` *(or `None — internal capability consumed by another capability in this slice`)*
- **Host Glue Placement (Orchestrator Scope):**
  - <Target host route / cron / page wrapper and auth guard notes>
