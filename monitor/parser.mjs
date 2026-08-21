/**
 * Politiet.no embeds incident data in the Next.js RSC payload as `initialThread`.
 * The payload is often escaped inside a JS string (`\"initialThread\":{...}`).
 */
export function extractInitialThread(html) {
  const marker = 'initialThread'
  const markerIndex = html.indexOf(marker)
  if (markerIndex === -1) {
    throw new Error('Could not find initialThread payload in page HTML')
  }

  let index = markerIndex + marker.length
  while (html[index] === '\\' || html[index] === '"' || html[index] === ' ') {
    index += 1
  }

  if (html[index] !== ':') {
    throw new Error('initialThread marker was not followed by a colon')
  }
  index += 1

  while (html[index] === ' ' || html[index] === '\n') index += 1
  if (html[index] !== '{') {
    throw new Error('initialThread payload did not start with an object')
  }

  let depth = 0
  const start = index

  for (let i = index; i < html.length; i += 1) {
    if (html[i] === '{') depth += 1
    if (html[i] === '}') {
      depth -= 1
      if (depth === 0) {
        const raw = html.slice(start, i + 1)
        const json = raw.replace(/\\"/g, '"').replace(/\\\\/g, '\\')
        return JSON.parse(json)
      }
    }
  }

  throw new Error('Could not parse initialThread JSON from page HTML')
}

export async function fetchThread(url) {
  const response = await fetch(url, {
    headers: {
      'User-Agent':
        'PolitiloggenMonitor/1.0 (+https://github.com/gvsh-png/Viewmodel-Generator-CS2)',
      Accept: 'text/html,application/xhtml+xml',
    },
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch page: HTTP ${response.status}`)
  }

  const html = await response.text()
  return extractInitialThread(html)
}

export function formatMessageTime(iso) {
  return new Intl.DateTimeFormat('nb-NO', {
    timeZone: 'Europe/Oslo',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

export function summarizeThread(thread) {
  return {
    id: thread.id,
    title: `${thread.category}: ${thread.municipality}, ${thread.area}`,
    district: thread.district,
    isActive: thread.isActive,
    updatedOn: thread.updatedOn,
    lastMessageOn: thread.lastMessageOn,
    messageCount: thread.messages?.length ?? 0,
    messages: (thread.messages ?? []).map((message) => ({
      id: message.id,
      text: message.text,
      createdOn: message.createdOn,
      updatedOn: message.updatedOn,
      type: message.type,
    })),
  }
}
