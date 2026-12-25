// @ts-check

const MAX_PATH_CHARS = 200
const ENABLE_REASONS = Object.freeze(['no-pointer', 'cwd-missing', 'no-git-root'])
const POINTER_REASONS = Object.freeze([
  'pointer-corrupt',
  'pointer-unsupported-schema',
  'pointer-unreadable',
  'pointer-not-a-file',
  'pointer-oversize',
])

export const BIND_HINT_REASONS = Object.freeze([...ENABLE_REASONS, ...POINTER_REASONS])

/** @param {unknown} value @returns {string} */
function quotePath(value) {
  const text = typeof value === 'string' ? value : ''
  const cleaned = text
    // eslint-disable-next-line no-control-regex -- stripping the control characters that would break the one-line frame
    .replace(/[\u0000-\u001f\u007f`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (cleaned === '') return '(not recorded)'
  const points = [...cleaned]
  return points.length <= MAX_PATH_CHARS
    ? cleaned
    : `${points.slice(0, MAX_PATH_CHARS - 1).join('')}…`
}

const NO_MEMORY_TAIL =
  'This session has no project memory to inject, and mem_search cannot resolve a project either. Tell the user plainly; do not pretend memory exists.'

/** @param {object|null} resolution @returns {string|null} */
export function bindHintText(resolution) {
  if (resolution === null || typeof resolution !== 'object') return null
  const reason = typeof resolution.reason === 'string' ? resolution.reason : ''
  if (!BIND_HINT_REASONS.includes(reason)) return null
  if (reason === 'cwd-missing') {
    return (
      `obsidian-mem: the directory recorded for this session \`${quotePath(resolution.cwd)}\` no longer exists or is no longer a directory (imported historical sessions often carry paths from an old machine or an old name). ` +
      `${NO_MEMORY_TAIL}\n` +
      'Recovery: have the user open a new session in a project directory that exists now; do not try to create that directory or rewrite any pointer.'
    )
  }
  if (reason === 'no-pointer') {
    return (
      `obsidian-mem: the repository \`${quotePath(resolution.repoRoot ?? resolution.cwd)}\` has no memory pointer (.obsidian-mem), ` +
      `${NO_MEMORY_TAIL}\n` +
      'Put this choice to the user and act on their choice; do not call bind or write any file before the user decides:\n' +
      '1. Enable now: call mem_admin(action="bind", mode="local"); the plugin will create the pointer and initialize the vault skeleton;\n' +
      '2. Not now: write nothing; this session continues with no memory (the next session will ask again).'
    )
  }
  if (reason === 'no-git-root') {
    return (
      `obsidian-mem: \`${quotePath(resolution.cwd)}\` is not in a git repository, so it does not enter long-term memory by default, ` +
      `${NO_MEMORY_TAIL}\n` +
      'Ask the user whether to make this directory its own project (non-git directories are supported too); do not call bind before the user decides:\n' +
      '1. Yes: call mem_admin(action="bind", mode="local"); the pointer will be written in that directory itself;\n' +
      '2. Not now: do nothing; this session will not mention it again.'
    )
  }
  if (!POINTER_REASONS.includes(reason)) return null
  return (
    `obsidian-mem: the .obsidian-mem pointer at the repository root cannot be read (${reason}); the plugin will not guess, repair or overwrite it, ` +
    `${NO_MEMORY_TAIL}\n` +
    "Ask the user to handle it: check that file (restore from git if needed) and reopen the session; do not delete or rewrite it without the user's confirmation."
  )
}

/** @param {object|null} resolution @returns {string|null} */
export function bindHintCompactText(resolution) {
  if (resolution === null || typeof resolution !== 'object') return null
  const reason = typeof resolution.reason === 'string' ? resolution.reason : ''
  if (!BIND_HINT_REASONS.includes(reason)) return null
  if (reason === 'cwd-missing') {
    return "obsidian-mem: this session's recorded directory is gone; no project memory. Have the user open a new session in an existing project directory; do not create that directory or rewrite its pointer."
  }
  if (reason === 'no-pointer') {
    return 'obsidian-mem: this repository has no memory pointer, so no project memory this session. Ask the user whether to enable it; if yes, call mem_admin(action="bind", mode="local").'
  }
  if (reason === 'no-git-root') {
    return 'obsidian-mem: this directory is not in a git repository, so it is not in long-term memory by default. Ask the user whether to make it a project; if yes, call mem_admin(action="bind", mode="local").'
  }
  if (!POINTER_REASONS.includes(reason)) return null
  return `obsidian-mem: the memory pointer cannot be read (${reason}); no project memory this session. Ask the user to check it or restore it from git; do not delete or rewrite it.`
}

/** @param {object|null} resolution @param {number} [budget] @returns {string|null} */
export function bindHintWithin(resolution, budget = Number.POSITIVE_INFINITY) {
  const limit = Number.isSafeInteger(budget) && budget > 0 ? budget : Number.POSITIVE_INFINITY
  const detailed = bindHintText(resolution)
  if (detailed !== null && [...detailed].length <= limit) return detailed
  const compact = bindHintCompactText(resolution)
  return compact !== null && [...compact].length <= limit ? compact : null
}
