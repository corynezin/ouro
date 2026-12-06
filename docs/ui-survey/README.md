# Ouro UI survey

A tour of every screen in Ouro's two user interfaces, with a screenshot of each:

- **[Browser client](#browser-client)** (`server/web`): the web app served by every Ouro server at `/web/`.
- **[iPhone app](#iphone-app)** (`apps/mobile`): the Expo / React Native app.

The two don't share code, so a feature can look different in each, or exist in only one. Sections are ordered by how
much they matter in everyday use: the agent list and chat first, settings and setup last.

All data in the screenshots is made up. They come from a throwaway server started by
[`tools/demo-server.ts`](tools/demo-server.ts): a real `ourod` in its own data directory, with the stand-in model in
place of Claude, filled with eight agents in different states, a group chat, open questions, a goal, tasks and a
schedule. See [Regenerating the screenshots](#regenerating-the-screenshots).

The demo cast:

| Agent | State shown | Used for |
|---|---|---|
| `trip-planner` | idle, pinned, open question, tag `travel` | markdown table, inline question with choices |
| `garden-planner` | open-ended goal between cycles, open question, tag `home` | goal screen |
| `inbox-triage` | idle, has a weekday schedule | code block |
| `web-redesign` | in a turn ("Thinking") | working state |
| `tax-receipts` | done, tags `finance`, `home` | finished agent |
| `flight-search` | idle, member of `#lisbon-trip` | group chat |
| `photo-cleanup` | stopped | stopped state |
| `old-experiment` | archived | archived list |
| `concierge` | Ouro's built-in front-door agent, pinned | |

---

## Browser client

Desktop light mode at 1280×800 unless noted. Screenshots: [`screenshots/web/`](screenshots/web/).

### 1. Home: the sidebar

![Home](screenshots/web/01-home.png)

The left column is the whole app's navigation:

- **Header**: a green dot when connected, the server's name (`mac-mini`) with a menu to switch servers, **New agent**,
  and the settings gear.
- **Search** across agents, tasks and messages (⌘K).
- **Shortcuts**: Activity, Questions (with a count, highlighted when any are open), Tasks, Summaries, New group,
  Refresh.
- **Focus**: limits the list to chosen tags (see [Focus](#21-focus-by-tag)).
- **Pinned**: agents and groups kept at the top.
- **Agents**: one row per agent with its avatar, state dot, tags, badges (`1 Waiting` for an open question, `∞` for a
  goal), unread count, and the latest one-line summary of what it did.
- **Questions**: open questions inline, answerable straight from the list with their choice buttons, or snoozed.
- **Groups**, and a folded **Archived** section at the bottom.
- **Plan usage chip** at the bottom left (`Claude: 18%`): the share of the Claude plan's usage window used so far.

With no chat picked, the main pane says "Pick a chat, or press ⌘K to search."

### 2. Chatting with an agent

![Agent chat](screenshots/web/02-chat-agent.png)

- **Header**: the agent's name and state line (`idle · turn finished · 2 waiting`), **Next** (jump to the next unread
  chat, with a count), **Log**, **Set goal**, **More**.
- **LATEST** strip: the agent's newest summary, always visible above the conversation.
- The first message is the agent's **task**, labelled as such. Read receipts (`✓ Read`) show when the agent took it in.
- Agent replies render **markdown**: tables, bold, lists, code.
- An agent's **question** appears in the conversation with its choices, and again above the composer as a pinned
  answer bar (`Waiting · Which hotel should I book?` with the choices and *Question options*).
- **Composer**: Attach (files and photos) and a message box.

#### Code blocks

![Code in a chat](screenshots/web/03-chat-code.png)

Fenced code is syntax-styled with a copy button; inline code is shaded.

#### An agent at work

![Working agent](screenshots/web/04-chat-working.png)

While an agent is in a turn, the header shows its live state (`Thinking · deliveries dispatched`) with a running timer,
and the sidebar row says what it's doing.

#### A finished agent

![Done agent](screenshots/web/05-chat-done.png)

After `ouro done`, the agent's state reads `done` and its final report is the last message.

#### Composer with a draft

![Composer draft](screenshots/web/27-composer-draft.png)

Drafts are kept per chat, so switching chats doesn't lose them.

#### Message actions

![Message actions](screenshots/web/28-message-menu.png)

Right-click (or the ⋯ button) on a message: **Copy**, **Select text**, **Copy link** (a deep link to that message), and
**Remind me…** (bring the message back as unread at a chosen time).

### 3. Questions

![Questions](screenshots/web/23-questions.png)

Every open question from every agent in one list, each with its choices, a link to open it in its chat, and **Snooze**.
The sidebar's *Questions (2)* button opens it.

### 4. Group chats

![Group chat](screenshots/web/06-group-chat.png)

Groups (`#lisbon-trip`) hold the person and several agents. A post that `@mentions` an agent wakes it; other members
get it as information only. Agent posts show the sender's name and avatar. The header shows the member count, **Pin**
and **Details**.

![Group details](screenshots/web/26-group-details.png)

Group details: who created it, which computer hosts it, the member list with **Remove** / **Leave**, and **Add people or
agents**.

![New group](screenshots/web/22-new-group.png)

**New group**: an optional name, a checklist of agents, and *Other address* for agents or people on other computers.

### 5. Starting an agent

![New agent](screenshots/web/07-new-agent.png)

**New agent**: the task, an optional name (generated from the task if blank), working folder, tags, the model (server
default, Fable 5.2, Opus 5.5, Sonnet 5.5, Haiku 5.5, …), and **Add files** to attach files to the task.

### 6. Activity

![Activity](screenshots/web/11-activity.png)

A feed of everything that happened across all chats, newest first, grouped by time ("Last hour"). Each thing the person
sent is shown with the replies it got under it, so it reads as threads. Agents still working show inline ("web-redesign
is thinking"). Filters: **Everything**, **Voice**, **Unread** (with a count).

### 7. Tasks and responsibilities

![Tasks](screenshots/web/10-tasks.png)

Tasks scoped by tags, each with an owner (the person or an agent), a due date and an optional repeat rule (shown as a
cron, e.g. `0 9 15 1,4,6,9 *`). Tabs: **Open**, **Completed**, **All**; a filter box; **+ New task**. Checking the box
completes a task.

![Task details](screenshots/web/10b-task-detail.png)

Selecting a task opens **Edit task** on the right: title, notes, owner, tags, due date and time, repeat; **Snooze alerts
& badge**; and **Deadline alerts & agent actions** (notify the person, or wake an agent with an instruction, at an offset
before or after the deadline).

![New task](screenshots/web/10c-new-task.png)

### 8. Summaries

![Summaries](screenshots/web/12-summaries.png)

Every agent's latest summary in one place: a headline and a few bullet details of what it did, with its state and time.
Summaries are written by a small model from each agent's log.

### 9. Search

![Search](screenshots/web/17-search.png)

Typing in the search box filters the sidebar live: matching **agents** first, then **In your chats**, matching messages
with the hit highlighted. Each result jumps to that message.

### 10. Agent details, log and goal

![More menu](screenshots/web/19-chat-more-menu.png)

The chat's **More** menu: Unpin, Log, Context (context packages granted to the agent), Set a goal, Summaries, Details,
Tags, Chat details, **Stop**, **Archive**.

![Agent details](screenshots/web/08-agent-details.png)

**Details**: state, model, working folder, who created it and who it reports to, created time, queued messages; the task;
**Usage** (its estimated share of the plan's 5-hour and weekly windows, and when they reset); and **Lately**, its latest
summary.

![Agent log](screenshots/web/09-agent-log.png)

**Log**: the agent's raw transcript: messages it received, every tool call (here `Bash` running `ouro reply` and
`ouro ask`) and its result, and the model's own text. For seeing exactly what an agent did.

![Goal](screenshots/web/18-goal.png)

**Goal**: a standing objective the agent works on in cycles. Shows the status (`∞ Active`, between cycles, next cycle
in N minutes), the goal text, kind (*Open-ended*, *Finishing*, or *Checked* by a command), cycle count, cycle interval
(1m to 1d), **Pause…** and **Edit**.

![Chat details](screenshots/web/25-chat-details.png)

**Chat details** for a direct chat: creation, host computer, members.

### 11. Row actions

![Row actions](screenshots/web/20-row-actions.png)

The ⋯ on an agent row: **Pin to top**, **Stop** (and Archive / Unarchive depending on state).

### 12. Focus by tag

![Focus](screenshots/web/21-focus.png)

**Focus** shows only agents with the chosen tags (`travel`, `home`, `finance`, *Untagged*). Out-of-focus agents are
hidden and their notifications are silent, except for blocking questions. *Show everything* clears it.

### 13. Settings

![Settings](screenshots/web/13-settings.png)

The settings hub, one page per area:

| Page | What's there |
|---|---|
| ![](screenshots/web/40-settings-01-server-settings.png) **Server settings** | Machine name, version, default model; limits (maximum running agents, total budget); auto-archive completed agents after N hours; reply reminders. |
| ![](screenshots/web/40-settings-02-updates.png) **Server release and backups** | The running release, base updates from the upstream repository, and the private source backup. |
| ![](screenshots/web/16-updates.png) **Web app updates** | Which web release is running; check automatically or now. |
| ![](screenshots/web/40-settings-03-switch-server.png) **Switch server** | Every server this browser is paired with; rename; add a **New server**; **Networks**. |
| ![](screenshots/web/40-settings-04-hosted-servers.png) **Hosted servers** | Cloud servers (Sprites) this server made. |
| ![](screenshots/web/40-settings-05-hosted-server-setup.png) **Hosted server setup** | Set up a hosted server from an invite code. |
| ![](screenshots/web/40-settings-06-integrations.png) **Integrations** | Claude (sign-in / credentials), ChatGPT, OpenRouter, GitHub, AWS, Sprites, Tailscale: status and a manage/connect action each. |
| ![](screenshots/web/40-settings-07-computers-and-networks.png) **Computers and networks** | Link other computers (over Tailscale) so agents can run and message across them; start or join a network. |
| ![](screenshots/web/15-archived.png) **Archived agents** | Archived agents with their last summary and **Unarchive**. |
| ![](screenshots/web/40-settings-08-pinned-chats.png) **Pinned chats** | Reorder pins. |
| ![](screenshots/web/40-settings-09-chat-list.png) **Chat list** | When quiet agents fold into the Idle section. |
| ![](screenshots/web/40-settings-10-people-and-devices.png) **People and devices** | Invite someone, pair another device, the people on this server and their devices, sign out. |
| ![](screenshots/web/40-settings-11-notifications.png) **Notifications** | Quiet hours, urgent questions breaking through, browser push notifications. |

![Server switcher](screenshots/web/24-server-switcher.png)

The server name in the header opens the same switcher.

### 14. Pairing

![Pairing](screenshots/web/34-pair.png)

An unpaired browser sees the pairing page: paste the one-time code from `ouro pair` (or open the web link it prints).
Also: pair with a different server, **Paste and pair**, **Saved servers** (other servers this browser knows), and **Set
up a hosted server**.

### 15. Dark mode and phone-size layout

![Dark](screenshots/web/30-dark-home.png)

Follows the system's light/dark setting.

| Phone list | Phone chat | Phone dark |
|---|---|---|
| ![](screenshots/web/31-phone-list.png) | ![](screenshots/web/32-phone-chat.png) | ![](screenshots/web/33-phone-dark-chat.png) |

At phone width the sidebar and chat become separate screens with a back button.

---

## iPhone app

In progress: the app is being built for the iOS Simulator against the same demo server.

---

## Regenerating the screenshots

```sh
# 1. A demo server (keeps running; writes its URL and a device token to /tmp/ouro-demo.json, mode 600)
node --no-warnings docs/ui-survey/tools/demo-server.ts /tmp/ouro-demo.json

# 2. Browser client: needs playwright-core and Google Chrome
npm i --no-save playwright-core
node docs/ui-survey/tools/web-survey.mjs            # all, or a regex: web-survey.mjs '^40'
```

`demo-server.ts` drives agents with stand-in scripts (a JSON step list on the last line of each message), then stops the
server and strips those lines from the messages, the agents' tasks and their logs, and replaces the stand-in's
summaries with hand-written ones, so the screenshots read like real use. Desktop screenshots are then scaled to 1600 px
wide (`sips -Z 1600`).
