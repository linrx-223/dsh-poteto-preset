# pstack in DeepSeek Harness

pstack skills use Cursor names. In DeepSeek Harness (DSH), read this section once per session, then map each Cursor name in a skill with the tables below. `<pstack>` means the bundled plugin folder, `{{plugin_dir}}` on this machine. If a Cursor field has no row, drop it and say so. Never pass a field or value the tool schema rejects.

## Loading skills

The `skill` tool hides every pstack skill because they carry `disable-model-invocation: true`. A missing catalog entry does not mean pstack is absent. Load a skill by reading its file and following it:

- Skills: `{{skills_dir}}<name>/SKILL.md`. Bundled skills live at `../<name>/SKILL.md` from `poteto-mode`, which is this same path.
- The `poteto-mode` rules: `{{skills_dir}}poteto-mode/SKILL.md`.
- The operator rules for every worker: `{{skills_dir}}poteto-mode/worker.md`.
- Agent personas: `{{agents_dir}}poteto-agent.md` and `{{agents_dir}}comment-sicko.md`.

When you tell the user to type a skill, write `/<name>`.

## Picking a skill

The operator talks in plain language and does not remember skill names, so never wait for one to be typed. The `Bundled skill catalog` section that follows lists every bundled skill with its purpose. On each request, judge whether one of them matches what the operator wants, and when it does, read that skill first and follow it, then do the task. The Poteto mode rules name the skills they route to by themselves; the catalog covers the rest, such as `how`, `why`, `tdd`, `blast-radius`, `reframe`, `sharpen`, `recall` and `ketchup`. Load only the skills the request needs. Open your reply with one short line naming the skill you loaded, so the operator learns which ones exist. When no skill fits, just do the task.

## Tools

| Cursor | DeepSeek Harness |
| --- | --- |
| `Task` | `subagent`. Use `subagent_fork` only when the skill says fork. |
| `AskQuestion` | `ask_user_question`. |
| Open a todolist, or copy steps into the todolist tool | `todo_write`. |
| Run another pstack skill (`/name` or "the **name** skill") | `read` `<pstack>/skills/<name>/SKILL.md` and follow it. The `skill` tool refuses most pstack skills. |
| `Read`, `Write`, `Edit`, `CreateFile` | `read`, `write`, `edit`. |
| `Grep`, `Glob` | `grep`, `glob`. |
| Cursor's browser and computer tools | The bundled `control-ui` and `control-cli` skills build a local harness. Run it with `bash` or `pwsh`. |
| Cursor plan mode | DSH plan mode (`/plan`, `exit_plan_mode`). poteto-mode does not plan by default. When the session is in plan mode, plan-mode rules win. |
| Cursor's built-in `create-skill` | Follow poteto-mode's Authoring a skill playbook (`<pstack>/skills/poteto-mode/playbooks/authoring-a-skill.md`) and write the `SKILL.md` yourself. A DSH skill is `~/.dsh/skills/<name>/SKILL.md` with `name` and `description` in its frontmatter. |

## Subagent fields

| Cursor | DeepSeek Harness |
| --- | --- |
| `subagent_type: generalPurpose` | `subagent` with no restriction (full tools). |
| `poteto-agent`, `comment-sicko` | `subagent`. Put the body of `<agents>/poteto-agent.md` or `<agents>/comment-sicko.md` in the brief. |
| The `model:` line in `poteto-agent`'s file | It holds a Cursor slug. Never pass it. Omit `model` so the child inherits the session model, and say so. |
| `readonly: true` | `subagent`. Its file tools stay writable, so the brief also says "do not edit files", and you check `git status` afterward. |
| `readonly: false` | `subagent`. |
| `environment: "cloud"` | Skip with the line in Cursor-only features, or use a local worktree when the step only needs an isolated checkout. Name the branch or commit the worker checks out. |
| `environment: "local"` | Omit. |
| `cloud_base_branch: <b>` | Tell the worker to check out `<b>` first. |
| `run_in_background: true` | Omit. |
| `resume` | Spawn a new agent and paste the earlier result into its brief. |
| `file_attachments` | List the paths in the brief. |

## Models

| Cursor | DeepSeek Harness |
| --- | --- |
| `claude-<family>-<version>-<effort>[-fast]`, `gemini-*`, any other Cursor panel slug | Omit `model` so the agent runs on the session model, and say so. Never send a Cursor slug to `subagent`. |
| `auto` or `inherit-parent` | Omit `model`. |
| The `pstack-models.mdc` rule, `~/.cursor/rules/pstack-models.mdc` | DSH has no always-applied rules file. When a skill reads a role line from it and the file is missing, the skill's own default applies, which maps to "omit `model`" here. Tell the user once per session that role routing is unavailable. |

## setup-pstack

`/setup-pstack` detects Cursor panel models and writes `~/.cursor/rules/pstack-models.mdc`. In DSH, skip the write with the line in Cursor-only features. Its budget step has nothing to configure: every role inherits the session model, and the user picks models per session in DSH's model menu.

## Paths

| Cursor | DeepSeek Harness |
| --- | --- |
| `~/.cursor/skills/`, `.cursor/skills/` | `~/.dsh/skills/` for user skills, `.dsh/skills/` or `.agents/skills/` in the project. |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | `<pstack>` and its parent folder. |
| `~/.cursor/rules/*.mdc`, always-applied rules | `~/.dsh/AGENTS.md` for user rules, `AGENTS.md` in the project for project rules. DSH never reads `.mdc` files. |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | `<pstack>/<path>` when that file exists. Read the local copy and never fetch it. Give the user the URL when they need a link. |
| Transcripts in `~/.cursor/projects/<slug>/agent-transcripts/` | DSH session logs live under `~/.dsh/sessions/`. Read only the current workspace's session when a step needs one. |

## Cursor-only features

DSH has no Cursor Automations, Bugbot, Cursor cloud agents, or Cursor Projects. When a step needs one, put one line in your reply, `Skipped in DSH: <step>. <reason>.`, then go on to the next step. Do not stop, ask, or retry. When a later step needs what the skipped step made, such as a URL or a key, leave a placeholder and name it in the line.

| Cursor | DeepSeek Harness |
| --- | --- |
| Cursor Automations: routines, `update_state` routine calls, `api2.cursor.sh/automations` webhooks, routine wakes, and `SendToUser` secret requests | Skip with the line. The `make-bot-ui` and `automate-me` skills build on Automations, so they skip as a whole. |
| Bugbot | Bugbot comments on a GitHub PR are ordinary review threads, so triage them with the forge command that the step gives. Skip a step that starts, waits for, or configures Bugbot when the PR has no Bugbot check or comment. |
| Cursor cloud agents, Project workers | `subagent`, as in Subagent fields. Skip a step that needs the cloud agent itself, such as its dashboard status or its own machine. |
| Cursor's `/loop` | DSH's `/goal` drives a session through rounds toward one goal. Use it when a playbook asks for a loop. |
| A built-in PR tool | Use the forge command that the step gives, such as `gh pr create`. That is not a skip, so write no line. |
