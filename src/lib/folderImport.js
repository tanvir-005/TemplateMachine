import { readSnippetFile } from '@/lib/snippetFileUpload'

function normalizeFolderName(name) {
  return String(name ?? '').trim().replace(/\s+/g, ' ')
}

export function uniqueSnippetTitle(title, usedTitles) {
  const baseTitle = title || 'Imported Snippet'
  let candidate = baseTitle
  let suffix = 2
  while (usedTitles.has(candidate.toLowerCase())) {
    candidate = `${baseTitle} (${suffix})`
    suffix += 1
  }
  usedTitles.add(candidate.toLowerCase())
  return candidate
}

function getImportPath(file) {
  const path = String(file.webkitRelativePath || file.name || '')
  const parts = path.split(/[\\/]/).filter(Boolean)

  if (parts.length === 4) {
    parts.shift()
  }
  if (parts.length !== 3) {
    return null
  }

  const [category, block, filename] = parts
  const cleanCategory = normalizeFolderName(category)
  const cleanBlock = normalizeFolderName(block)
  if (!cleanCategory || !cleanBlock || !filename) {
    return null
  }
  return { category: cleanCategory, block: cleanBlock }
}

export async function parseFolderImportFiles(files) {
  const categoriesByName = new Map()
  const issues = []
  let snippetCount = 0

  for (const file of Array.from(files || [])) {
    const relativePath = file.webkitRelativePath || file.name || 'Unknown file'
    const folderPath = getImportPath(file)
    if (!folderPath) {
      issues.push({
        path: relativePath,
        message: 'File is not inside a Category/Topic folder structure.',
      })
      continue
    }

    try {
      const snippet = await readSnippetFile(file)
      const categoryKey = folderPath.category.toLowerCase()
      if (!categoriesByName.has(categoryKey)) {
        categoriesByName.set(categoryKey, {
          name: folderPath.category,
          blocksByName: new Map(),
        })
      }

      const category = categoriesByName.get(categoryKey)
      const blockKey = folderPath.block.toLowerCase()
      if (!category.blocksByName.has(blockKey)) {
        category.blocksByName.set(blockKey, {
          name: folderPath.block,
          snippets: [],
          usedTitles: new Set(),
        })
      }

      const block = category.blocksByName.get(blockKey)
      block.snippets.push({
        ...snippet,
        title: uniqueSnippetTitle(snippet.title, block.usedTitles),
      })
      snippetCount += 1
    } catch (error) {
      issues.push({
        path: relativePath,
        message: error?.message || 'Unable to read file.',
      })
    }
  }

  const categories = [...categoriesByName.values()].map((category) => ({
    name: category.name,
    blocks: [...category.blocksByName.values()].map(({ name, snippets }) => ({
      name,
      snippets,
    })),
  }))

  return {
    categories,
    categoryCount: categories.length,
    blockCount: categories.reduce((total, category) => total + category.blocks.length, 0),
    snippetCount,
    issues,
  }
}
