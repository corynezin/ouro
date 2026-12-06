// A throwaway Ouro server filled with made-up agents, chats, asks, goals, tasks and schedules, for screenshots of the
// UIs. Nothing here touches the real server: it runs in its own data directory with the stand-in model.
//   node docs/ui-survey/tools/demo-server.ts [out.json]
// Prints, and writes to out.json, the server's URL and a paired device token. Stays up until killed.
import { DatabaseSync } from 'node:sqlite'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { JourneyRun, standInScript, waitFor } from '../../../journeys/harness.ts'

const out = process.argv[2] ?? '/tmp/ouro-demo.json'
const run = new JourneyRun()
const cleanup = () => { void run.cleanup().finally(() => process.exit(0)) }
process.on('SIGINT', cleanup)
process.on('SIGTERM', cleanup)

// A neutral folder and machine name, so nothing in the screenshots names the computer they were taken on.
mkdirSync('/tmp/projects', { recursive: true })
run.addServerEnv({ OURO_MACHINE_NAME: 'mac-mini', OURO_DEFAULT_FOLDER: '/tmp/projects' })
await run.startServer()
const phone = await run.pairDevice('iPhone')

const reply = (text: string) => ({ do: 'run', command: `ouro reply <<'EOF_MSG'\n${text}\nEOF_MSG`, said: text })
const run_ = (command: string) => ({ do: 'run', command })
/** The turn's last words, which the lists show as its latest activity. */
const note = (text: string) => ({ do: 'text', text })
/** A message as the person writes it, with the stand-in's script on a last line that's stripped afterwards. */
const scripted = (text: string, ...steps: object[]) => {
  // A turn that ends on a command shows that command as the agent's latest activity: end on words instead.
  const last = steps.at(-1) as { said?: string } | undefined
  const tail = last?.said ? [{ do: 'text', text: last.said.split('\n')[0]!.replace(/[*`|]/g, '').slice(0, 100) }] : []
  return `${text}\n${standInScript(...steps.map(({ said: _, ...step }: { said?: string }) => step), ...tail)}`
}

async function create(name: string, task: string, ...steps: object[]) {
  await phone.command('create_agent', { task: scripted(task, ...steps), name, model: 'stand-in', folder: null })
  return waitFor(`${name} to exist`, async () => (await phone.snapshot()).agents.find((agent) => agent.name === name))
}
async function idle(name: string) {
  return waitFor(`${name} to be idle`, async () => {
    const agent = (await phone.snapshot()).agents.find((candidate) => candidate.name === name)
    return agent?.state.state === 'idle' ? agent : null
  }, 60_000)
}
async function send(to: string, text: string, ...steps: object[]) {
  await phone.command('send_message', { to, text: steps.length ? scripted(text, ...steps) : text, attachmentIds: [], wake: 'wake', answersAskId: null })
}

// 1. A trip planner with a markdown itinerary and an open question.
await create('trip-planner', 'Plan a 5-day trip to Lisbon in March for two. Budget around $3,000.',
  reply(`Here's a first draft of the Lisbon trip:

| Day | Plan | Est. cost |
|-----|------|-----------|
| 1 | Arrive, Alfama walk, fado dinner | $180 |
| 2 | Belém: tower, monastery, pastéis | $120 |
| 3 | Day trip to Sintra | $210 |
| 4 | LX Factory, Time Out Market | $140 |
| 5 | Cascais beach, fly home | $90 |

**Flights:** TAP nonstop from Newark, about $1,150 for two.
**Hotels:** three options shortlisted, all under $200/night.`),
  { do: 'cost', usd: 0.42 },
  { do: 'plan_usage', windows: [{ windowMinutes: 300, usedFraction: 0.34, resetsAt: Date.now() + 2 * 3600_000, status: 'allowed' }, { windowMinutes: 10080, usedFraction: 0.18, resetsAt: Date.now() + 4 * 86400_000, status: 'allowed' }] },
  run_(`ouro ask human "Which hotel should I book?" --choice 'Memmo Alfama ($190)' --choice 'Lumiares ($175)' --choice 'The Lumen ($160)'`), note('Asked which hotel to book.'))
await idle('trip-planner')

// 2. A finished agent.
await create('tax-receipts', 'Sort the receipts in ~/Downloads into a spreadsheet for 2026 taxes.',
  reply('Found **14 receipts** in Downloads. 3 were duplicates, so 11 went into `receipts-2026.csv`.\n\n- Medical: $1,240\n- Charity: $650\n- Home office: $410'),
  run_('ouro done "Sorted 11 receipts into receipts-2026.csv (3 duplicates skipped)"'))

// 3. An agent with a code answer, then a follow-up exchange.
await create('inbox-triage', 'Write a script that labels newsletters in my inbox so I can skim them on Fridays.',
  reply(`Here's the filter rule I set up:

\`\`\`python
def is_newsletter(msg):
    return "List-Unsubscribe" in msg.headers \\
        or msg.sender.endswith("@substack.com")
\`\`\`

Run \`python triage.py --dry-run\` first to see what it would label.`))
await idle('inbox-triage')
await send('inbox-triage', 'Looks good. Run it every weekday at 7:30.', run_('ouro schedule add inbox-triage --cron "30 7 * * 1-5" --name morning-triage "Label new newsletters"'), reply('Done: it runs weekdays at 7:30 as **morning-triage**.'))
await idle('inbox-triage')

// 4. An agent with a goal and tasks.
const garden = await create('garden-planner', 'Plan the vegetable garden for this spring.',
  reply('I drafted a planting calendar. Tomatoes and peppers start indoors in early March; peas go out mid-March.'),
  run_('ouro ask human "Order tomato seeds now or wait until February?" --choice "Now" --choice "February"'))
await idle('garden-planner')
await phone.command('set_goal', { agentId: garden.id, text: 'Keep the planting calendar up to date with the 10-day forecast.', kind: { kind: 'open_ended' }, intervalSeconds: 86400 })
await idle('garden-planner').catch(() => null)

// 5. An agent that is working right now (held at a barrier, so it stays in its turn).
await create('web-redesign', 'Make the web client look elegant. Start with the chat view.',
  reply('On it. First pass:\n\n- softer sidebar with **avatars**\n- message bubbles with tails\n- a calmer composer\n\nI\'ll send screenshots once it renders.'))
await idle('web-redesign')
await send('web-redesign', 'Sounds good. Keep it light and native-feeling.', { do: 'barrier', name: 'redesign-working' })

// 6. A stopped agent and an archived one.
const photo = await create('photo-cleanup', 'Find duplicate photos in ~/Pictures.', reply('Found 212 likely duplicates (3.4 GB). Want me to move them to a review folder?'))
await idle('photo-cleanup')
await phone.command('stop_agent', { agentId: photo.id })
const old = await create('old-experiment', 'Try out the new image model.', reply('Tried it: results are in `samples/`.'))
await idle('old-experiment')
await phone.command('archive_agent', { agentId: old.id })

// 7. A group chat.
await create('flight-search', 'Watch fares for Newark to Lisbon in March.', reply('Watching fares. Cheapest nonstop right now: **$575** per person on TAP.'))
await idle('flight-search')
const { chat: group } = await phone.command('create_chat', { title: 'lisbon-trip', members: ['human', 'trip-planner', 'flight-search'] })
await phone.command('post_to_chat', { chatId: group.id, text: scripted('Kicking off planning for Lisbon. @flight-search keep an eye on fares; trip-planner owns the itinerary.',
  run_(`ouro reply 'On it. Fare alert: TAP nonstop dropped to $548 per person for Mar 12-17.'`), note('Posted a fare update.')), attachmentIds: [] })
await idle('flight-search')

// 8. Tags, pins, tasks.
await phone.command('set_agent_tags', { agentId: (await phone.agent('trip-planner')).id, tags: ['travel'] })
await phone.command('set_agent_tags', { agentId: (await phone.agent('flight-search')).id, tags: ['travel'] })
await phone.command('set_agent_tags', { agentId: garden.id, tags: ['home'] })
await phone.command('set_agent_tags', { agentId: (await phone.agent('tax-receipts')).id, tags: ['home', 'finance'] })
await phone.command('pin', { target: { kind: 'agent', agentId: (await phone.agent('trip-planner')).id } })
const day = 86400_000
await phone.command('create_task', { title: 'Renew passport', notes: 'Expires in May; Portugal needs 3 months validity.', owner: 'human', dueAt: Date.now() + 5 * day, tags: ['travel'] })
await phone.command('create_task', { title: 'Book Sintra train tickets', owner: 'trip-planner', dueAt: Date.now() + 12 * day, tags: ['travel'] })
await phone.command('create_task', { title: 'File quarterly estimated taxes', owner: 'human', dueAt: Date.now() + 2 * day, tags: ['finance'], recurrence: { kind: 'cron', cron: '0 9 15 1,4,6,9 *' } })
await phone.command('create_task', { title: 'Water seedlings', owner: 'garden-planner', dueAt: Date.now() + day / 2, tags: ['home'] })

// Strip the stand-in scripts from what the person "wrote", so screenshots show only the text.
function scrub() {
  const db = new DatabaseSync(join(run.dataDir, 'ouro.db'))
  const rows = db.prepare("SELECT seq, text FROM messages WHERE text LIKE '%standin:%'").all() as Array<{ seq: number; text: string }>
  const update = db.prepare('UPDATE messages SET text = ? WHERE seq = ?')
  const strip = (text: string) => text.replace(/\n?standin:\s*\[.*\]\s*$/m, '').trimEnd()
  for (const row of rows) update.run(strip(row.text), row.seq)
  for (const agent of db.prepare("SELECT id, task FROM agents WHERE task LIKE '%standin:%'").all() as Array<{ id: string; task: string }>) {
    db.prepare('UPDATE agents SET task = ? WHERE id = ?').run(strip(agent.task), agent.id)
  }
  // The stand-in's summaries only echo its commands: write what a real model's would say.
  const summaries: Record<string, [string, string[]]> = {
    'trip-planner': ['Drafted a 5-day Lisbon itinerary; asked which hotel to book', ['Built a day-by-day plan with costs (about $740 of activities)', 'Found TAP nonstop flights, about $1,150 for two', 'Shortlisted three hotels under $200/night and asked which to book']],
    'tax-receipts': ['Sorted 11 receipts into receipts-2026.csv', ['Scanned ~/Downloads and found 14 receipts', 'Skipped 3 duplicates', 'Totals: medical $1,240, charity $650, home office $410']],
    'inbox-triage': ['Wrote a newsletter filter; scheduled it weekdays at 7:30', ['Wrote triage.py with a List-Unsubscribe rule', 'Added the morning-triage schedule (30 7 * * 1-5)']],
    'garden-planner': ['Drafted the planting calendar; waiting on seed timing', ['Tomatoes and peppers start indoors early March', 'Peas go out mid-March', 'Asked whether to order seeds now']],
    'web-redesign': ['Restyling the chat view: avatars, bubble tails, calmer composer', ['Proposed a first pass for the chat view', 'Now editing style.css']],
    'photo-cleanup': ['Found 212 likely duplicate photos (3.4 GB)', ['Hashed ~/Pictures and grouped near-duplicates', 'Waiting for a go-ahead before moving anything']],
    'old-experiment': ['Tried the new image model; samples saved', ['Generated 24 samples into samples/']],
    'flight-search': ['Watching EWR-LIS fares; posted a $548 fare alert to #lisbon-trip', ['Cheapest nonstop was $575 per person on TAP', 'Dropped to $548 for Mar 12-17']],
  }
  for (const [name, [line, details]] of Object.entries(summaries)) {
    db.prepare('UPDATE summaries SET line = ?, details_json = ? WHERE agent_id IN (SELECT id FROM agents WHERE name = ?)').run(line, JSON.stringify(details), name)
    // A live line covers what came after the last summary: fold it into a new summary instead.
    const live = db.prepare('SELECT agent_id, covers_through_at FROM live_lines WHERE agent_id IN (SELECT id FROM agents WHERE name = ?)').get(name) as { agent_id: string; covers_through_at: number } | undefined
    if (live) {
      const { next } = db.prepare('SELECT COALESCE(MAX(number), 0) + 1 AS next FROM summaries WHERE agent_id = ?').get(live.agent_id) as { next: number }
      db.prepare("INSERT INTO summaries (agent_id, number, at, line, details_json, covers_through_at, model, cost_usd) VALUES (?, ?, ?, ?, ?, ?, 'stand-in', 0)").run(live.agent_id, next, Date.now(), line, JSON.stringify(details), Date.now())
      db.prepare('DELETE FROM live_lines WHERE agent_id = ?').run(live.agent_id)
    }
  }
  db.close()
  // The journals too, for the log view: same length, since the server keeps a byte cursor into each.
  const agentsDir = join(run.dataDir, 'agents')
  for (const id of readdirSync(agentsDir)) {
    const path = join(agentsDir, id, 'journal.jsonl')
    if (!existsSync(path)) continue
    const bytes = readFileSync(path)
    const text = bytes.toString('utf8')
    const scrubbed = text.replace(/\\nstandin:\[.*?\]"(?=,"at")/g, (match) => ' '.repeat(Buffer.byteLength(match) - 1) + '"')
    if (scrubbed !== text && Buffer.byteLength(scrubbed) === bytes.length) writeFileSync(path, scrubbed)
    // Mark the whole journal summarized, so the stand-in doesn't write new summaries over the ones above.
    const progress = new DatabaseSync(join(run.dataDir, 'ouro.db'))
    progress.prepare("UPDATE summary_progress SET record_json = json_set(record_json, '$.coveredThroughCursor', ?, '$.pendingSince', NULL, '$.pendingChars', 0) WHERE agent_id = ?").run(bytes.length, id)
    progress.prepare('UPDATE live_lines SET covered_through_cursor = ? WHERE agent_id = ?').run(bytes.length, id)
    progress.close()
  }
}
await run.killServer('SIGTERM')
scrub()
await run.startServer()
// Summaries can still be written just after a restart: wait, and scrub once more.
for (let round = 0; round < 2; round++) {
  await new Promise((done) => setTimeout(done, 10_000))
  await run.killServer('SIGTERM')
  scrub()
  if (round === 0) await run.startServer()
}
await run.startServer()

const info = { url: run.url, token: phone.token, deviceId: phone.deviceId, dataDir: run.dataDir, dir: run.dir }
writeFileSync(out, JSON.stringify(info, null, 2), { mode: 0o600 })
console.log(JSON.stringify({ ...info, token: '(in out file)' }))
// Stay up.
setInterval(() => {}, 1 << 30)
