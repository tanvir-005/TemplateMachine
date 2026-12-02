import { escapeHtml } from '@/compiler/renderLatex'

export function generateCoverHtml(notebook) {
  const title = notebook?.title?.trim() || 'Competitive Programming Reference'
  const teamName = notebook?.teamName?.trim()
  const university = notebook?.university?.trim()
  const contestName = notebook?.contestName?.trim()
  const coach = notebook?.coach?.trim()
  const date = notebook?.createdAt?.trim()
  const members = (notebook?.members || [])
    .map((m) => (typeof m === 'string' ? m.trim() : m?.name?.trim()))
    .filter(Boolean)

  const metaRows = []
  if (teamName) {
    metaRows.push(`<div class="tm-cover-row"><span class="tm-cover-label">Team</span><span class="tm-cover-value">${escapeHtml(teamName)}</span></div>`)
  }
  if (university) {
    metaRows.push(`<div class="tm-cover-row"><span class="tm-cover-label">Institution</span><span class="tm-cover-value">${escapeHtml(university)}</span></div>`)
  }
  if (contestName) {
    metaRows.push(`<div class="tm-cover-row"><span class="tm-cover-label">Contest</span><span class="tm-cover-value">${escapeHtml(contestName)}</span></div>`)
  }
  if (members.length > 0) {
    metaRows.push(`<div class="tm-cover-row"><span class="tm-cover-label">Members</span><span class="tm-cover-value">${members.map(escapeHtml).join(' &middot; ')}</span></div>`)
  }
  if (coach) {
    metaRows.push(`<div class="tm-cover-row"><span class="tm-cover-label">Coach</span><span class="tm-cover-value">${escapeHtml(coach)}</span></div>`)
  }
  if (date) {
    metaRows.push(`<div class="tm-cover-row"><span class="tm-cover-label">Date</span><span class="tm-cover-value">${escapeHtml(date)}</span></div>`)
  }

  return `
    <section class="tm-cover">
      <div class="tm-cover-inner">
        <div class="tm-cover-kicker">COMPETITIVE PROGRAMMING REFERENCE</div>
        <h1 class="tm-cover-title">${escapeHtml(title)}</h1>
        ${
          metaRows.length > 0
            ? `<div class="tm-cover-meta">${metaRows.join('\n')}</div>`
            : ''
        }
      </div>
    </section>
  `
}
