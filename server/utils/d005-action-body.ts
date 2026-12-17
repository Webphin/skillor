import { createError, getHeader, getRequestWebStream } from 'h3'
import type { H3Event } from 'h3'
import { d005Limits } from '../../shared/site/d005-limits.ts'

/** Bound both declared and streamed request bytes before parsing review actions. */
export async function readD005Action(event: H3Event): Promise<Record<string, unknown>> {
  const contentType = getHeader(event, 'content-type')?.split(';')[0]?.trim().toLowerCase()
  if (contentType !== 'application/json') throw createError({ statusCode: 415, statusMessage: 'Expected JSON' })
  const length = getHeader(event, 'content-length')
  if (length !== undefined && (!/^\d+$/.test(length) || Number(length) > d005Limits.actionBytes)) {
    throw createError({ statusCode: 413, statusMessage: 'Request too large' })
  }
  const stream = getRequestWebStream(event)
  if (!stream) throw createError({ statusCode: 400, statusMessage: 'Missing request body' })
  const reader = stream.getReader()
  const chunks: Uint8Array[] = []
  let bytes = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      // Drain rejected streams without retaining oversized data. H3 v1's Node
      // stream adapter does not detach its data listener on reader cancellation.
      if (bytes <= d005Limits.actionBytes) chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }
  if (bytes > d005Limits.actionBytes) throw createError({ statusCode: 413, statusMessage: 'Request too large' })
  let input: unknown
  try {
    input = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)))
  } catch {
    throw createError({ statusCode: 400, statusMessage: 'Invalid JSON' })
  }
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw createError({ statusCode: 400, statusMessage: 'Expected JSON object' })
  }
  return input as Record<string, unknown>
}
