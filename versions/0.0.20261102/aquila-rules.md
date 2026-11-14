## Aquila Version
0.0.202611021035

## Assumptions
1. The project is made on Next.js. Typescript is used. The project is just a monolith.
1. Infrastructure and PostgreSQL database are hosted on **Railway** (Supabase has been deprecated; any mention of Supabase in the codebase or docs is legacy).
1. Aquila is based on .mds, that are used to generate code, but all typescript glue code is not aquila. Aquila will produce vertical slices (or components) and libraries, made for NextJS. Aquila products will be glued together leveraging NextJS
1. Aquila is a framework to generate code, and to be able to easily diagram it. Each slice can be represented as a box, each library can be represented inside a box (as a sub-box, a small icon, or whatever other means)

## File rules
1. All aquila files are .md, and start with "aquila". They can only be named aquila-rules.md (this file), aquila-library-xxxx.md, or aquila-slice-xxxx.md.
1. All Aquila vertical slices live inside the root `aquila-slices/` folder (e.g., `aquila-slices/xxxx/`), and all Aquila libraries live inside the root `aquila-libraries/` folder (e.g., `aquila-libraries/xxxx/`). The old `slices/` directory (e.g., `slices/patrimonio`) is legacy and NOT part of Aquila.
1. Slices and libraries date-updated is metadata contained in git. That is, from git we can infer the slice "date-updated" field.
1. aquila-library-xxxx.md (per example aquila-library-logging_utils.md) is a file describing a library, either front or back.
1. aquila-slice-xxxx.md (per example aquila-slice-tenant_service.md) describes a vertical slice, that can contain both frontend or backend logic.
1. Both aquila-library and aquila-slice are NOT code files. They describe the functionality of the library or slice. Both produce code files, in typescript or other languages, that clearly indicate the father aquila file.
1. Code files produced under an aquila file always indicate the following: parent (slice .md file, or null for root-level slices), relevant functionalities. And additional "date-updated" is inferred from git, the last update date, the date of the last commit.
1. aquila-library should not depend on other aquila-library files, only under specific human-indication this should be considered.
1. aquila-library produces a library, a class, hook, or something an slice can use. How the library can be used must be clearly stated.
1. aquila-slice can have only one parent. If the slice has a parent, it MUST explicitly state the parent name.
1. Each aquila-slice has its own db tables, prefixed with a 5 letter abreviation of the slice name. Per example "Tenant Underwriting" tables can be named teund_xxxx, where teund is the arbitrary 5 letter abbreviation.
1. aquila-slice's can interact only through their interfaces. No DB is shared, no code files, nothing. The two slices might use the same "library" library, that is fine, but never expose their own code files. Even between parent and children the communication is via interfaces.
1. A slice can export a FE function, a FE component or a BE function. Only that.
1. Two slices can only interact if they (1) share the same parent, or (2) have a parent-children relation.
1. All code generated under a slice or library MUST be dated before or at the same time that the "date-updated" field of the slice.

## aquila-library example

## aquila-library generated code example

## aquila-slice example

## aquila-slice generated code example

## Agentic work
1. The main orchestrator can handle NextJS glue code and read all aquila files, it must not read aquila-generated code, that is left for specialized agents.
2. The orchestrator MUST NOT peek into aquila-generated code, only into the aquila files (mds) and exposed interfaces. When a change is required in an aquila-library or aquila-slice, a dedicated library-agent or slice-agent must be used. Its context provided by the orchestrator, and it is only allowed to see into the relevant aquila file and all its generated code. Per example, an orchestrator thinking about a change that affects Foo and Boo slices, when requiring more detail whether the change is possible or advisable, must ask Foo and Boo individual agents, and NOT peek by himself.
3. Each slice and each library must be fully contained in a folder. The glue code, handled by the orchestrator, chooses what components to import. So per example, orchestrator for page at "/" just shows the "landing-page" component exported by the aquila-slice-landing_page.md. Maybe the landing page slice internally has a list of recommendations from recommendation slice, but that is hidden from the orchestrator when just reading the landing page basics.
4. When a change is planned for a slice or library, absolutely no change (creation, update or delete of files) is allowed until a aquila-library-xxxx-plan.md file (same for libraries) is created. This plan file must be created in dev branch and commited, then a new branch must be created to do all required work, until the plan becomes the current file, that is the aquila-library-xxxx.md file.
5. Changes in the DB must be really careful not to break the current implementation. So in general, DB changes need user approval, unless is 100% sure they won t break existing changes
6. By default, the slice-agent must: read planned changes in aquila plan files -> test directly sql changes in dev environment, and keep track of them in a .sql file; so they can be rollback on problems or when job is done -> write code -> create unit tests -> check code passes or back to first step -> create slice tests -> check code passes slice tests or back to write code -> update aquila file (by moving implemented changes from plan file to real aquila file) -> rollback sql changes in dev environment and create proper flyway migration, run migration and all tests again
7. In the plan implementation branch, DB changes are first added to a temporal `.sql` file (along with their rollback statements) and applied directly in the dev environment. Only when the full plan is implemented and error-free are those temporal SQL changes rolled back in the dev environment and a proper Flyway migration is created, executed, and verified.
8. **Subagent Model Selection:** While the main Orchestrator runs on a high-reasoning model (e.g., Argon), all spawned `slice-agent` and `library-agent` subagents MUST be invoked using **Gemini Flash High** (`Model: "flash"` in `invoke_subagent`).
9. **Frequent Atomic Commits on Dedicated Branch:** Every spawned agent (`slice-agent` / `library-agent`) MUST commit frequently on the dedicated implementation branch after each logical step (e.g., after creating the temporal `.sql`, after writing code, after unit tests pass, after slice tests pass, after promoting the `.md` file, and after the final Flyway migration) so the branch maintains a complete, granular git history.
10. **Structured Subagent Result Summaries:** Every spawned agent MUST return a clear, structured summary of its results to the Orchestrator (status, commits made, tests executed, SQL applied/rolled back, and any errors). The Orchestrator uses this summary to decide whether to advance to the next step, instruct the agent to remediate, or trigger a rollback.
11. **Autonomous Progress & Blocker Protocol (`dev` Visibility):** Agents must advance autonomously as far as possible. If an unresolvable blocker or ambiguity requiring human intervention is encountered:
    - Commit all current work-in-progress on the dedicated implementation branch (rolling back any broken temporal DB state if necessary).
    - Create a detailed summary of what was accomplished and what caused the block inside the `temporal/` folder (and commit it on the dedicated branch).
    - Switch back to the `dev` branch (`git checkout dev`), update the corresponding `aquila-slice-xxxx-plan.md` (or `aquila-library-xxxx-plan.md`) with a `## Current Blockers / Status` section detailing the exact block and link to the summary, and commit the updated plan on `dev`. This guarantees the human can see the live status of all ongoing work simply by inspecting the `-plan.md` files on the `dev` branch.

