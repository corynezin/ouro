// The web client tour: one screenshot per screen/state, against the demo server.
import { open, shot, browser, demo } from './survey-lib.mjs'
const only = process.argv[2] ? new RegExp(process.argv[2]) : null
const snap = await (await fetch(`${demo.url}/v2/snapshot`, { headers: { authorization: `Bearer ${demo.token}` } })).json()
const agentId = (n) => snap.agents.find((a) => a.name === n && a.state.state !== 'archived')?.id
const chatOf = (n) => snap.chats.find((c) => c.kind === 'direct' && c.members.some((m) => m.address === n))?.id
const group = snap.chats.find((c) => c.kind === 'group')?.id
const steps = [
  ['01-home', '', null],
  ['02-chat-agent', `#/chat/${chatOf('trip-planner')}`, null],
  ['03-chat-code', `#/chat/${chatOf('inbox-triage')}`, null],
  ['04-chat-working', `#/chat/${chatOf('web-redesign')}`, null],
  ['05-chat-done', `#/chat/${chatOf('tax-receipts')}`, null],
  ['06-group-chat', `#/chat/${group}`, null],
  ['07-new-agent', '#/new', null],
  ['08-agent-details', `#/agent/trip-planner`, null],
  ['09-agent-log', `#/log/trip-planner`, null],
  ['10-tasks', '', async (p) => { await p.getByRole('button', { name: 'Tasks', exact: true }).first().click(); await p.waitForTimeout(800) }],
  ['11-activity', '', async (p) => { await p.getByRole('button', { name: 'Activity', exact: true }).first().click(); await p.waitForTimeout(800) }],
  ['12-summaries', '#/summaries', null],
  ['13-settings', '#/settings', null],
  ['14-servers', '#/servers', null],
  ['15-archived', '#/archived', null],
  ['16-updates', '#/updates', null],
  ['17-search', '', async (p) => { await p.getByPlaceholder(/Agents, tasks, messages/).click(); await p.keyboard.type('Lisbon'); await p.waitForTimeout(1500) }],
  ['18-goal', `#/chat/${chatOf('garden-planner')}`, async (p) => { await p.getByRole('button', { name: 'Goal', exact: true }).first().click(); await p.waitForTimeout(800) }],
  ['19-chat-more-menu', `#/chat/${chatOf('trip-planner')}`, async (p) => { await p.getByRole('button', { name: 'More', exact: true }).first().click(); await p.waitForTimeout(600) }],
  ['20-row-actions', '', async (p) => { await p.getByRole('button', { name: 'Actions for inbox-triage' }).click(); await p.waitForTimeout(600) }],
  ['21-focus', '', async (p) => { await p.getByRole('button', { name: /^Focus/ }).click(); await p.waitForTimeout(600) }],
  ['22-new-group', '', async (p) => { await p.getByRole('button', { name: 'New group' }).click(); await p.waitForTimeout(600) }],
  ['23-questions', '', async (p) => { await p.getByRole('button', { name: /^Questions/ }).first().click(); await p.waitForTimeout(600) }],
  ['24-server-switcher', '', async (p) => { await p.getByRole('button', { name: /Switch server/ }).click(); await p.waitForTimeout(600) }],
  ['25-chat-details', `#/chat/${chatOf('trip-planner')}`, async (p) => { await p.getByRole('button', { name: 'More', exact: true }).first().click(); await p.waitForTimeout(400); await p.getByRole('button', { name: 'Chat details' }).click(); await p.waitForTimeout(800) }],
  ['26-group-details', `#/chat/${group}`, async (p) => { await p.getByRole('button', { name: 'Details', exact: true }).first().click(); await p.waitForTimeout(800) }],
  ['10b-task-detail', '', async (p) => { await p.getByRole('button', { name: 'Tasks', exact: true }).first().click(); await p.waitForTimeout(600); await p.getByText('Renew passport').first().click(); await p.waitForTimeout(800) }],
  ['10c-new-task', '', async (p) => { await p.getByRole('button', { name: 'Tasks', exact: true }).first().click(); await p.waitForTimeout(600); await p.getByRole('button', { name: '+ New task' }).first().click(); await p.waitForTimeout(800) }],
  ['27-composer-draft', `#/chat/${chatOf('trip-planner')}`, async (p) => { await p.locator('textarea').last().fill('Book the Lumiares, and add a fado night on day 2.'); await p.waitForTimeout(400) }],
  ['28-message-menu', `#/chat/${chatOf('trip-planner')}`, async (p) => { const m = p.locator('.message, .bubble').filter({ hasText: 'first draft' }).first(); await m.hover(); await m.click({ button: 'right' }); await p.waitForTimeout(600) }],
  ...['Server settings', 'Updates', 'Switch server', 'Hosted servers', 'Hosted server setup', 'Integrations', 'Computers and networks', 'Pinned chats', 'Chat list', 'People and devices', 'Notifications'].map((label, i) => [`40-settings-${String(i + 1).padStart(2, '0')}-${label.toLowerCase().replaceAll(' ', '-')}`, '#/settings', async (p) => { await p.locator('dialog[open]').getByText(label, { exact: true }).first().click(); await p.waitForTimeout(900) }]),
]
for (const [name, hash, act] of steps) {
  if (only && !only.test(name)) continue
  try {
    const p = await open(hash)
    if (act) await act(p)
    await shot(p, name)
    console.log(`== ${name}\n` + (await p.evaluate(() => ([...document.querySelectorAll('dialog[open]')].at(-1) ?? document.querySelector('main') ?? document.body).innerText.replace(/\n+/g, ' | ').slice(0, 300))))
    await p.context().close()
  } catch (e) { console.log(`!! ${name}: ${e.message.split('\n')[0]}`) }
}
// Variants: dark, phone, pairing.
if (!only || only.test('var')) {
  for (const [name, hash, o] of [['30-dark-home', `#/chat/${chatOf('trip-planner')}`, { scheme: 'dark' }], ['31-phone-list', '', { width: 390, height: 844 }], ['32-phone-chat', `#/chat/${chatOf('trip-planner')}`, { width: 390, height: 844 }], ['33-phone-dark-chat', `#/chat/${chatOf('inbox-triage')}`, { width: 390, height: 844, scheme: 'dark' }]]) {
    const p = await open(hash, o); await shot(p, name); await p.context().close()
  }
  const c = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }); const p = await c.newPage()
  await p.goto(`${demo.url}/web/`); await p.waitForTimeout(1200); await shot(p, '34-pair'); await c.close()
}
await browser.close()
