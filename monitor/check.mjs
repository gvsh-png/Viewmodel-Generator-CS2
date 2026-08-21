import { readFile, writeFile } from 'node:fs/promises'
import { DISCORD_WEBHOOK_URL, STATE_PATH, TARGET_URL } from './config.mjs'
import { sendDiscordUpdate } from './discord.mjs'
import { fetchThread, summarizeThread } from './parser.mjs'

async function readState() {
  try {
    const raw = await readFile(STATE_PATH, 'utf8')
    return JSON.parse(raw)
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') {
      return null
    }
    throw error
  }
}

function findNewMessages(previous, current) {
  const knownIds = new Set((previous?.messages ?? []).map((message) => message.id))
  return (current.messages ?? []).filter((message) => !knownIds.has(message.id))
}

function hasStatusChanged(previous, current) {
  if (!previous) return false
  return previous.isActive !== current.isActive
}

async function writeState(state) {
  await writeFile(STATE_PATH, `${JSON.stringify(state, null, 2)}\n`, 'utf8')
}

export async function runCheck({ notifyOnFirstRun = false } = {}) {
  const thread = await fetchThread(TARGET_URL)
  const snapshot = summarizeThread(thread)
  const previous = await readState()
  const newMessages = findNewMessages(previous, snapshot)
  const statusChanged = hasStatusChanged(previous, snapshot)
  const hasUpdate = newMessages.length > 0 || statusChanged
  const shouldNotify =
    hasUpdate && (previous !== null || notifyOnFirstRun) && DISCORD_WEBHOOK_URL

  if (shouldNotify) {
    await sendDiscordUpdate(DISCORD_WEBHOOK_URL, {
      thread,
      newMessages,
      statusChanged,
    })
  }

  const nextState = {
    ...snapshot,
    lastCheckedAt: new Date().toISOString(),
    lastNotifiedAt: shouldNotify ? new Date().toISOString() : previous?.lastNotifiedAt ?? null,
  }

  await writeState(nextState)

  return {
    hasUpdate,
    newMessages,
    statusChanged,
    notified: Boolean(shouldNotify),
    snapshot: nextState,
  }
}

const isDirectRun = process.argv[1]?.endsWith('check.mjs')

if (isDirectRun) {
  runCheck({ notifyOnFirstRun: process.argv.includes('--notify-initial') })
    .then((result) => {
      console.log(JSON.stringify(result, null, 2))
    })
    .catch((error) => {
      console.error(error instanceof Error ? error.message : error)
      process.exitCode = 1
    })
}
