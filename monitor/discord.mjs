import { TARGET_URL } from './config.mjs'
import { formatMessageTime } from './parser.mjs'

function buildEmbed({ thread, newMessages, statusChanged }) {
  const status = thread.isActive ? 'Pågår' : 'Avsluttet'
  const color = thread.isActive ? 0xfdda25 : 0x5f5d5c

  const fields = [
    {
      name: 'Status',
      value: status,
      inline: true,
    },
    {
      name: 'Distrikt',
      value: thread.district,
      inline: true,
    },
    {
      name: 'Område',
      value: `${thread.municipality}, ${thread.area}`,
      inline: true,
    },
  ]

  if (statusChanged) {
    fields.push({
      name: 'Status endret',
      value: thread.isActive
        ? 'Saken er markert som pågående igjen.'
        : 'Saken er markert som avsluttet.',
      inline: false,
    })
  }

  for (const message of newMessages) {
    fields.push({
      name: `Ny melding · ${formatMessageTime(message.createdOn)}`,
      value: message.text.slice(0, 1024),
      inline: false,
    })
  }

  return {
    title: `Politiloggen: ${thread.category}`,
    url: TARGET_URL,
    description: statusChanged
      ? 'Det er en oppdatering på hendelsen du følger.'
      : `${newMessages.length} ny${newMessages.length === 1 ? '' : 'e'} melding${newMessages.length === 1 ? '' : 'er'} fra Politiloggen.`,
    color,
    fields,
    footer: {
      text: 'Politiloggen Monitor',
    },
    timestamp: new Date().toISOString(),
  }
}

export async function sendDiscordUpdate(webhookUrl, payload) {
  if (!webhookUrl) {
    throw new Error('DISCORD_WEBHOOK_URL is not configured')
  }

  const body = {
    username: 'Politiloggen Monitor',
    embeds: [buildEmbed(payload)],
  }

  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`Discord webhook failed: HTTP ${response.status} ${text}`)
  }
}
