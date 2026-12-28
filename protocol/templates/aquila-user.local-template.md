---
name: "<Your Name>"
profile: "tech"                    # business | tech | custom
default_skill: "aquila-cto"        # aquila-product | aquila-cto
detail_level: "concise"            # concise | deep
---
# Optional freeform instructions on how interactive agents should communicate with you

<!--
Aquila Local Human Profile (`0.7.20261228`)
Save as `<repo>/aquila-user.local.md` and make sure `aquila-user.local.md` is listed in `<repo>/.gitignore`.

- Read ONLY by interactive chats (e.g. `read-context.mjs --interactive`) to route open-ended requests to `default_skill`,
  adapt tone / vocabulary / architectural depth to `profile` + `detail_level`, and highlight `queues/human/pending/`
  items whose `audience` matches your profile.
- NEVER read by headless loops (`aquila-step.mjs`, cron `cto` / `cteo` / `persona-qa`): contracts, work orders, and
  commits stay 100% deterministic regardless of whose machine runs them.
- Optional: if this file does not exist, agents simply use repo defaults.
-->
