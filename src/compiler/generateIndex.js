import { escapeHtml } from '@/compiler/renderLatex'

export function buildTocGroups({ blocks, categories }) {
  const categoryMap = new Map()
  for (const cat of categories || []) {
    categoryMap.set(cat.id, cat.name)
  }

  const groupMap = new Map()
  const orderedGroups = []

  for (const block of blocks || []) {
    const hasUsable = (block.snippets || []).some((s) => s.content && s.content.trim())
    if (!hasUsable) continue

    const catName = block.categoryId ? categoryMap.get(block.categoryId) : null
    const groupKey = catName ? `cat:${block.categoryId}` : 'uncategorized'
    const groupTitle = catName || 'Uncategorized'

    if (!groupMap.has(groupKey)) {
      const group = {
        key: groupKey,
        title: groupTitle,
        isUncategorized: !catName,
        items: [],
      }
      groupMap.set(groupKey, group)
      orderedGroups.push(group)
    }

    groupMap.get(groupKey).items.push({
      id: block.id,
      title: block.title?.trim() || 'Untitled Topic',
    })
  }

  // Keep Uncategorized last while preserving relative order of categorized groups
  const categorized = orderedGroups.filter((g) => !g.isUncategorized)
  const uncategorized = orderedGroups.filter((g) => g.isUncategorized)
  const finalGroups = [...categorized, ...uncategorized]

  return finalGroups.map((group, gIdx) => ({
    ...group,
    number: gIdx + 1,
    items: group.items.map((item, iIdx) => ({
      ...item,
      number: `${gIdx + 1}.${iIdx + 1}`,
    })),
  }))
}

export function formatPageNumber(pageNum) {
  if (!Number.isFinite(pageNum) || pageNum <= 0) return '--'
  return String(pageNum).padStart(2, '0')
}

export function generateIndexHtml({ blocks, categories, pageMap = {} }) {
  const groups = buildTocGroups({ blocks, categories })

  if (groups.length === 0) {
    return ''
  }

  const groupHtml = groups
    .map(
      (group) => `
      <div class="tm-toc-group">
        <div class="tm-toc-category">${group.number}. ${escapeHtml(group.title)}</div>
        <ul class="tm-toc-list">
          ${group.items
            .map((item) => {
              const pageLabel = formatPageNumber(pageMap[item.id])
              return `
                <li class="tm-toc-item">
                  <span class="tm-toc-entry">${escapeHtml(item.number)} ${escapeHtml(item.title)}</span>
                  <span class="tm-toc-leader" aria-hidden="true"></span>
                  <span class="tm-toc-page">${escapeHtml(pageLabel)}</span>
                </li>
              `
            })
            .join('\n')}
        </ul>
      </div>
    `,
    )
    .join('\n')

  return `
    <section class="tm-toc">
      <h2 class="tm-toc-heading">Table of Contents</h2>
      <div class="tm-toc-groups">
        ${groupHtml}
      </div>
    </section>
  `
}
