export const MAX_SNIPPET_FILE_BYTES = 2 * 1024 * 1024 // 2 MB

export const EXTENSION_TO_SNIPPET_TYPE = {
  '.txt': 'text',
  '.tex': 'latex',
  '.cpp': 'cpp',
  '.cc': 'cpp',
  '.cxx': 'cpp',
  '.c': 'cpp',
  '.h': 'cpp',
  '.hpp': 'cpp',
  '.py': 'python',
}

export const SUPPORTED_EXTENSIONS = Object.keys(EXTENSION_TO_SNIPPET_TYPE)
export const SUPPORTED_ACCEPT_ATTR = SUPPORTED_EXTENSIONS.join(',')

export function detectSnippetTypeFromFilename(filename) {
  const name = String(filename ?? '').trim().toLowerCase()
  const dotIdx = name.lastIndexOf('.')
  if (dotIdx <= 0 && dotIdx !== 0) {
    return null
  }
  const ext = name.slice(dotIdx)
  return EXTENSION_TO_SNIPPET_TYPE[ext] ?? null
}

export function extractSnippetTitleFromFilename(filename) {
  const name = String(filename ?? '').trim()
  if (!name) return 'Imported Snippet'
  const dotIdx = name.lastIndexOf('.')
  if (dotIdx <= 0) return name
  return name.slice(0, dotIdx) || 'Imported Snippet'
}

export async function readSnippetFile(file, maxBytes = MAX_SNIPPET_FILE_BYTES) {
  if (!file) {
    throw new Error('No file was selected.')
  }

  const type = detectSnippetTypeFromFilename(file.name)
  if (!type) {
    throw new Error(
      `Unsupported file type for "${file.name}". Supported extensions: ${SUPPORTED_EXTENSIONS.join(', ')}.`,
    )
  }

  if (file.size > maxBytes) {
    const limitMb = (maxBytes / (1024 * 1024)).toFixed(1)
    throw new Error(`File "${file.name}" exceeds the ${limitMb} MB size limit.`)
  }

  if (file.size === 0) {
    throw new Error(`File "${file.name}" is empty.`)
  }

  let content
  try {
    content = typeof file.text === 'function' ? await file.text() : await readFileViaReader(file)
  } catch {
    throw new Error(`Unable to read file "${file.name}".`)
  }

  if (!content || !content.trim()) {
    throw new Error(`File "${file.name}" contains only whitespace or is empty.`)
  }

  if (new TextEncoder().encode(content).byteLength > maxBytes) {
    const limitMb = (maxBytes / (1024 * 1024)).toFixed(1)
    throw new Error(`File "${file.name}" exceeds the ${limitMb} MB size limit.`)
  }

  return {
    title: extractSnippetTitleFromFilename(file.name),
    type,
    content,
  }
}

function readFileViaReader(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '')
    reader.onerror = () => reject(new Error('FileReader failed'))
    reader.readAsText(file)
  })
}
