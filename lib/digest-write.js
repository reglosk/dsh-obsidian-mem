import { promises as fs } from 'node:fs'

import { parseNote } from './frontmatter.js'
import { assertPluginOwnedNote } from './memory.js'
import { localDate } from './note-health.js'
import { resolveVaultFile } from './paths.js'
import { noteIdFor, sha256Hex } from './routing.js'
import { newTransactionId, runTransaction } from './transaction.js'

export const DIGEST_NOTE_PATH = '_meta/digest.md'
export const DIGEST_NOTE_MAX_CHARS = 8000
const req = (ok, msg) => {
  if (!ok) throw new RangeError(msg)
}

/** Render one `collectDigest` result as the owned `_meta/digest.md` Markdown note. @param {object} digest @param {{project: object, id: string, created: string, now?: Date}} input @returns {string} */
export function renderDigestNote(digest, { project, id, created, now = new Date() }) {
  req(digest && typeof digest === 'object', 'renderDigestNote requires a digest object')
  req(
    project && typeof project === 'object' && typeof project.projectId === 'string',
    'renderDigestNote requires a bound project',
  )
  req(typeof id === 'string' && id !== '', 'renderDigestNote requires a note id')
  const updated = localDate(now),
    w = digest.window ?? {},
    notes = digest.notes ?? {},
    col = digest.collection ?? {}
  const toDay = String(w.to ?? updated).slice(0, 10),
    byType = Array.isArray(notes.byType) ? notes.byType : [],
    recent = Array.isArray(digest.recent) ? digest.recent : [],
    app = digest.appraisal,
    findings = Array.isArray(app?.findings) ? app.findings : []
  const text = [
    '---',
    `id: ${id}`,
    'type: doc',
    `title: ${JSON.stringify(`Project digest ${toDay}`)}`,
    'status: active',
    'trust: agent',
    'harness: dsh',
    `project: ${project.projectId}`,
    `created: ${created}`,
    `updated: ${updated}`,
    'generated_by: dsh-obsidian-mem',
    '---',
    '',
    `# Project digest (${w.days ?? 1}-day window)`,
    '',
    `> Window ${String(w.from ?? '').slice(0, 10)} → ${toDay}.`,
    `> Sources checked: ${col.inspected ?? 0}; generated: ${String(digest.snapshot?.at ?? updated).slice(0, 10)}.`,
    '',
    '## Change counts',
    '',
    `- Created: ${notes.created ?? 0}`,
    `- Updated: ${notes.updated ?? 0}`,
    `- Superseded (current snapshot): ${notes.superseded ?? 0}`,
    '',
    '## Type distribution',
    '',
    ...(byType.length === 0
      ? ['- Nothing was created or updated in this window.']
      : byType.map((r) => `- ${r.type}: ${r.created} created, ${r.updated} updated`)),
    '',
    '## Hot layer',
    '',
    ...(digest.hot == null
      ? ['- Hot layer unavailable.']
      : [
          `- Using ${digest.hot.used} / ${digest.hot.capacity} code points; trigger threshold ${digest.hot.trigger}.`,
          ...(Array.isArray(digest.hot.sections) ? digest.hot.sections : []).map(
            (s) =>
              `- ${s.name}: complete entries: ${s.entries}, pointers: ${s.pointers}, movable: ${s.moveable}.`,
          ),
        ]),
    '',
    '## Queue',
    '',
    digest.queue == null
      ? '- Queue unavailable.'
      : `- Queued ${digest.queue.queued}, failed ${digest.queue.failed}, deferred ${digest.queue.deferred}.`,
    '',
    '## Recent references',
    '',
    ...(recent.length === 0
      ? ['- No recent entries to reference.']
      : recent.map((r) => `- [[${r.path}|${r.title}]] (${r.updated ?? 'no date'})`)),
    '',
    '## Needs review',
    '',
    ...(app == null
      ? ['- Appraisal unavailable.']
      : findings.length === 0
        ? ['- Nothing needs review.']
        : [
            ...findings.map(
              (f) => `- [${f.severity}] \`${f.code}\` ${f.title} (\`${f.path}\`): ${f.detail}`,
            ),
            ...(app.truncated === true ? ['- Scan truncated; only some results are shown.'] : []),
          ]),
    ...(col.incomplete === true
      ? [
          '',
          `> Collection was incomplete: ${Array.isArray(col.reasons) ? col.reasons.join(', ') : 'unknown reason'}.`,
        ]
      : []),
    ...(col.truncated === true
      ? [
          "> Sources exceeded this run's limit; the counts cover only the sources that were checked.",
        ]
      : []),
    '',
  ].join('\n')
  const chars = [...text].length
  if (chars > DIGEST_NOTE_MAX_CHARS) {
    throw Object.assign(
      new RangeError(
        `the rendered digest is ${chars} code points, over the ${DIGEST_NOTE_MAX_CHARS}-code-point note ceiling`,
      ),
      { code: 'digest-too-large' },
    )
  }
  return text
}

/** Create or update the project's plugin-owned `_meta/digest.md`. @param {object} binding @param {object} digest @param {{dataRoot: string, home?: string, now?: Date}} [options] @returns {Promise<{status: 'created'|'updated'|'unchanged', path: string, id: string, charCount: number, txId: string|null}>} */
export async function writeDigestNote(binding, digest, { dataRoot, home, now = new Date() } = {}) {
  req(
    binding && typeof binding === 'object' && binding.kind === 'bound',
    'writeDigestNote requires a bound project',
  )
  req(typeof dataRoot === 'string' && dataRoot !== '', 'writeDigestNote requires a dataRoot')
  const path = `${binding.relativeDir}/${DIGEST_NOTE_PATH}`
  const absolute = await resolveVaultFile(binding.vaultRoot, path)
  let before = null,
    id = null,
    created = localDate(now)
  try {
    before = await fs.readFile(absolute)
    const note = parseNote(before)
    assertPluginOwnedNote(note, path)
    id = note.data.id
    if (typeof note.data.created === 'string') created = note.data.created
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
  }
  id ??= noteIdFor('doc')
  const text = renderDigestNote(digest, { project: binding, id, created, now })
  const charCount = [...text].length,
    contents = Buffer.from(text)
  if (before !== null && before.equals(contents))
    return { status: 'unchanged', path, id, charCount, txId: null }
  const receipt = await runTransaction(
    binding,
    {
      txId: newTransactionId(),
      ...(before === null
        ? { creates: [{ path, contents }] }
        : { updates: [{ path, hash: sha256Hex(before), contents }] }),
      receipt: { action: 'digest-refresh' },
    },
    { dataRoot, home },
  )
  return {
    status: before === null ? 'created' : 'updated',
    path,
    id,
    charCount,
    txId: receipt.txId,
  }
}
