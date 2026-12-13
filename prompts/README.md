# AI Session History (`prompts/`)

This directory preserves the raw, unmodified AI conversation log for the development of **NOCTURNE**.

- `session-01-transcript.jsonl`: Unmodified JSONL transcript exported directly from the Google Antigravity session log (`/home/princerathod695/.gemini/antigravity/brain/88e90e2c-7ec7-4f91-b287-0bae98c44761/.system_generated/logs/transcript.jsonl`) prior to the final commit.

> Note: Because `session-01-transcript.jsonl` is committed while the final response turn is concluding, the final turn's closing assistant reply is written to the local Antigravity log immediately after the commit. To capture the post-session trailing line as well, run:
> ```bash
> cp /home/princerathod695/.gemini/antigravity/brain/88e90e2c-7ec7-4f91-b287-0bae98c44761/.system_generated/logs/transcript.jsonl prompts/session-01-transcript.jsonl
> ```
