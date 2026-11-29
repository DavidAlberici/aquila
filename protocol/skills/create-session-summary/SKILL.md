---
name: create-session-summary
description: Creates a summary of the current agentic development session and saves it to the standard directory. Trigger this when the user asks to summarize the session.
---

# Agentic Session Summary Generator

When the user asks you to summarize the session or create an agentic session summary, follow these steps exactly:

1. **Analyze the Session:** Review the conversation history to determine the primary goal, the key tasks accomplished, and the next steps.
2. **Determine Session Date (`YYYY-MM-DD`):**
   - Use the date of the message sent **immediately before** the user's request to create the session summary (not the current date when the summary command is issued).
   - *Example:* If a session spanned days 1, 2, and 3, and on day 6 the user orders the session summary creation, the session date MUST be day 3.
   - To get the exact timestamp of the preceding message if it is not visible in the prompt metadata, inspect the conversation transcript at `<appDataDir>\brain\<conversation-id>\.system_generated\logs\transcript.jsonl` and read the `created_at` timestamp of the step immediately before the `USER_INPUT` step that triggered this skill (fallback to the current date only if there is no prior message).
3. **Determine Filename:**
   - Directory: `agentic-development/agentic-sessions-summary/`
   - Format: `YYYY-MM-DD-NN-topic-of-session.md`
   - `YYYY-MM-DD` is the session date determined in Step 2.
   - `NN` is a sequential number for that date (e.g., `01`, `02`). List the directory first to find the next available number for that `YYYY-MM-DD`.
   - `topic-of-session` is a brief, hyphen-separated description of the work.
4. **Draft the Content:** Use the exact markdown template below:

   # Agentic Session: [Title]
   **Date:** YYYY-MM-DD
   **Goal:** [Brief description of the session's objective]

   ## Summary of Work
   1. **[Highlight 1]:** [Details]
   2. **[Highlight 2]:** [Details]

   ## Next Steps
   - [Next logical step 1]
   - [Next logical step 2]

5. **Save the File:** Write the document to the destination directory.
6. **Commit to Integration Branch (`dev` or `main`):**
   - Check existing branches (`git branch --list dev main`). Commit the summary to `dev` if the repository uses a `dev` branch, otherwise commit to `main` (staging `agentic-development/agentic-sessions-summary/<filename>` and committing with `docs(session-summary): add YYYY-MM-DD-NN-topic-of-session`).
7. **Confirm:** Provide the user with a clickable link to the newly created file and confirm the commit.
