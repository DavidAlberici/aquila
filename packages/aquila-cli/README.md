# `aquila-cli` (Fenced Software Zone)

This package contains the open-source **Aquila CLI & Interactive Visualizer** (`npx aquila map`, `lint`, `init`), cleanly fenced away from the pure-markdown protocol in [`../../versions/`](../../versions/).

It **dogfoods Aquila `0.2.20261125`** itself:
- Vertical slices live in `aquila-slices/<slice_name>/`
- Shared utilities live in `aquila-libraries/<library_name>/`
- Product intentions live in `aquila-intentions.md`
- Host glue (CLI bin + Vite/React app shell) lives in `bin/` and `src/`
