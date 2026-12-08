const { reviewCvWithAi } = require('./cvAi')
const { knownSkillNames, hasWord, escapeRegex } = require('./cvParser')
const { scoreCv, findIssues, findMissing, isHeading, headingType, SECTION_MAX, SAME_SKILL } = require('./cvStrength')

const SECTIONS = Object.keys(SECTION_MAX)
const LAYOUT_SEPARATOR = /\s*(?:>|→|\n)\s*/

const COMPARISON_LABELS = {
  short_summary: 'A short, specific summary',
  projects_with_tools: 'Projects with the tools used',
  full_skill_names: 'Real skills, written in full names',
  portfolio_link: 'A link to your work (GitHub or portfolio), if you have one',
  relevant_courses: 'Relevant courses listed under Education',
  one_page: 'One page, clear headings'
}

// pdf-parse adds "-- 1 of 2 --" page markers
const PAGE_MARKER = /^\s*-- \d+ of (\d+) --\s*$/gm

function cleanCvText(text) {
  return text
    .replace(PAGE_MARKER, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function isOnePage(text) {
  const pages = [...text.matchAll(PAGE_MARKER)].map((m) => Number(m[1]))
  // word files don't have markers so use length
  return pages.length ? Math.max(...pages) === 1 : text.split(/\s+/).length <= 600
}

const hasWorkLink = (text) => /github\.com|gitlab\.com|behance\.net|dribbble\.com|portfolio/i.test(text)

// find a sentence from the CV even if spacing / line breaks are different
function findInCv(text, quote) {
  const pattern = quote.trim().split(/\s+/).map(escapeRegex).join('\\s+')
  const match = new RegExp(pattern, 'i').exec(text)
  return match && { start: match.index, end: match.index + match[0].length, text: match[0] }
}

function headingLines(text) {
  return text.split('\n').map((line) => line.trim().replace(/:$/, '').toLowerCase())
}

const splitLayout = (value) => value.split(LAYOUT_SEPARATOR).map((h) => h.trim()).filter(Boolean)

// reorder has to use the CV's own headings
function validLayout(text, before, after) {
  const from = splitLayout(before).map((h) => h.toLowerCase())
  const to = splitLayout(after).map((h) => h.toLowerCase())
  const lines = headingLines(text)
  return (
    from.length > 1 &&
    from.every((h) => lines.includes(h)) &&
    [...from].sort().join() === [...to].sort().join() &&
    from.join() !== to.join()
  )
}

// returns anything in the rewrite that's not in the CV, or null.
// we tell the AI not to add stuff but this double checks it
function findAddedFact(after, section, cvText, knownSkills, before = '') {
  const skillIsIn = (text, skill) => {
    const shortForms = SAME_SKILL[skill.toLowerCase()] || []
    return [skill, ...shortForms].some((name) => hasWord(text, name))
  }
  const skillIsInCv = (skill) => skillIsIn(cvText, skill)

  // project lines can only mention tools they already mention
  if (section === 'projects') {
    const claimed = knownSkills.find((s) => hasWord(after, s) && !skillIsIn(before, s))
    if (claimed) return claimed
  }
  // short form = full name (JS = JavaScript)
  const isInCv = (word) => {
    if (hasWord(cvText, word)) return true
    return Object.entries(SAME_SKILL).some(
      ([full, shortForms]) =>
        (word.toLowerCase() === full || shortForms.includes(word.toLowerCase())) &&
        skillIsInCv(full)
    )
  }

  // compare whole numbers so 300+ matches 300 but not 30
  const findNumbers = (value) => value.match(/\d+(?:[.,]\d+)*/g) || []
  const cvNumbers = new Set(findNumbers(cvText))
  const number = findNumbers(after).find((n) => !cvNumbers.has(n))
  if (number) return number

  // student/graduate must match the CV ("finished university" -> graduate is ok)
  if (hasWord(after, 'student') && !hasWord(cvText, 'student')) return 'student'
  if (hasWord(after, 'graduate') && hasWord(cvText, 'student') && !hasWord(cvText, 'graduate')) return 'graduate'

  const skill = knownSkills.find((s) => hasWord(after, s) && !skillIsInCv(s))
  if (skill) return skill

  // split on hyphens, "JavaScript-based" -> "JavaScript" + "based"
  const words = [...after.matchAll(/[A-Za-z][A-Za-z0-9+#]*(?:[./][A-Za-z0-9+#]+)*/g)]
  for (const { 0: word, index } of words) {
    if (isInCv(word)) continue
    // skills list: every word must be in the CV
    if (section === 'skills' && !/^(and|courses|skills)$/i.test(word)) return word
    // otherwise check names (capitals mid sentence, or things like AWS, GraphQL)
    const before = after.slice(0, index)
    const startsSentence = index === 0 || /[.:!?·•\n(]\s*$/.test(before) || /(^|\n)\s*[-–*▪]\s*$/.test(before)
    const oddCapitals = /[A-Z0-9]/.test(word.slice(1))
    if (oddCapitals || (/^[A-Z]/.test(word) && !startsSentence)) return word
  }
  return null
}

const drop = (s, why) => console.warn(`CV suggestion dropped (${s.section}): ${why}`)
const HELPING = /\b(helped|assisted|supported|contributed)\b/i
const LINE_BULLET = /^[•\-*–▪·]\s*/

// filter out bad suggestions
function checkSuggestions(aiSuggestions, cvText, knownSkills) {
  const taken = []
  const kept = []

  const ranked = [...aiSuggestions].sort((a, b) => SECTIONS.indexOf(a.section) - SECTIONS.indexOf(b.section))
  for (const s of ranked) {
    let after = (s.after || '').trim()
    const reason = (s.reason || '').trim()
    let before = (s.before || '').trim()
    if (!after || !reason) { drop(s, 'empty'); continue }

    if (s.section === 'layout') {
      if (kept.some((k) => k.section === 'layout')) { drop(s, 'second layout change'); continue }
      if (!validLayout(cvText, before, after)) { drop(s, 'not a reorder of the CV headings'); continue }
    } else {
      const added = findAddedFact(after, s.section, cvText, knownSkills, before)
      if (added) { drop(s, `adds "${added}", which is not in the CV`); continue }
      // "Helped configure routers" -> "Configured routers" is not allowed, it overclaims
      if (HELPING.test(before) && !HELPING.test(after)) { drop(s, 'makes helping sound like doing it alone'); continue }

      if (before) {
        const found = findInCv(cvText, before)
        if (!found) { drop(s, 'before text is not in the CV'); continue }
        if (taken.some((t) => found.start < t.end && t.start < found.end)) { drop(s, 'overlaps another'); continue }
        if (found.text.toLowerCase() === after.toLowerCase()) { drop(s, 'changes nothing'); continue }
        taken.push(found)
        before = found.text // exact text so the frontend can highlight it
        // add the bullet back, gemini usually drops it
        const bullet = before.match(LINE_BULLET)
        if (bullet && !LINE_BULLET.test(after)) after = bullet[0] + after
      } else if (!['summary', 'skills'].includes(s.section) || kept.some((k) => k.section === s.section && !k.before)) {
        drop(s, 'nothing to replace')
        continue
      }
    }

    kept.push({ section: s.section, before, after, reason })
  }
  return kept
}

// suggestion value = how much it raises the score. if it lowers it we drop it.
// 0 points is ok, the rules just can't see the improvement
function addPoints(suggestions, text, startScore, scoreOptions) {
  const applied = []
  const kept = []
  let score = startScore
  for (const s of suggestions) {
    const row = { section: s.section, before_text: s.before, after_text: s.after, status: 'accepted' }
    const next = scoreCv(applySuggestions(text, [...applied, row]), scoreOptions).total
    if (next < score) { drop(s, `lowers the score from ${score} to ${next}`); continue }
    // reorder that adds nothing is just preference
    if (s.section === 'layout' && next === score) { drop(s, 'reorder adds nothing'); continue }
    applied.push(row)
    kept.push({ ...s, points: next - score })
    score = next
  }
  return kept
}

// CV review: AI writes the feedback, checks + score are done here
async function reviewCv(rawText, { major }) {
  const text = cleanCvText(rawText)
  const knownSkills = await knownSkillNames()
  const onePage = isOnePage(rawText)
  const scoreOptions = { knownSkills, onePage }
  const issues = findIssues(text, scoreOptions)
  const aiOptions = { major, issues, today: new Date().toISOString().slice(0, 10) }

  // problems exist but no suggestions came back, try one more time
  let aiSuggestions = []
  let checked = []
  for (let attempt = 0; attempt < 2 && !checked.length; attempt++) {
    const ai = await reviewCvWithAi(text, aiOptions)
    aiSuggestions = Array.isArray(ai.suggestions) ? ai.suggestions.filter((s) => SECTIONS.includes(s?.section)) : []
    checked = checkSuggestions(aiSuggestions, text, knownSkills)
    if (!issues.length && !aiSuggestions.length) break
  }

  // don't save a review saying there's nothing to fix when there is
  if ((issues.length || aiSuggestions.length) && !checked.length) throw new Error('No usable suggestions came back')

  const current = scoreCv(text, scoreOptions)
  const suggestions = addPoints(checked, text, current.total, scoreOptions)
  console.log(`CV review: ${issues.length} problems found, ${aiSuggestions.length} suggestions written, ${suggestions.length} kept`)
  return {
    strength: current.total,
    potential: current.total + suggestions.reduce((sum, s) => sum + s.points, 0),
    suggestions,
    comparison: { ...current.comparison, portfolio_link: hasWorkLink(text), one_page: onePage }
  }
}

function moveSections(text, before, after) {
  const lines = text.split('\n')
  const key = (line) => line.trim().replace(/:$/, '').toLowerCase()
  const from = splitLayout(before).map((h) => h.toLowerCase())
  // each section ends at the next heading so swapping two doesn't move the others
  const starts = lines
    .map((line, i) => (i > 0 && (isHeading(line) || from.includes(key(line))) ? i : -1))
    .filter((i) => i !== -1)
  const sections = starts.map((start, i) => lines.slice(start, starts[i + 1]).join('\n').trim())
  const headingOf = (section) => key(section.split('\n')[0])
  const listed = sections.filter((s) => from.includes(headingOf(s)))
  if (listed.length !== from.length) return text

  // swap the listed sections, others stay
  const byHeading = new Map(listed.map((s) => [headingOf(s), s]))
  const order = splitLayout(after).map((h) => byHeading.get(h.toLowerCase()))
  let next = 0
  const reordered = sections.map((s) => (from.includes(headingOf(s)) ? order[next++] : s))
  const top = lines.slice(0, starts[0]).join('\n').trim()
  return [top, ...reordered].filter(Boolean).join('\n\n')
}

// new section goes before the first heading (or at the end if none)
function addSection(text, title, body) {
  if (title === 'Skills') return `${text}\n\n${title}\n${body}`
  const lines = text.split('\n')
  const first = lines.findIndex((line, i) => i > 0 && isHeading(line))
  if (first === -1) return `${text}\n\n${title}\n${body}`
  return [...lines.slice(0, first), title, body, '', ...lines.slice(first)].join('\n')
}

// CV text with accepted suggestions applied
function applySuggestions(rawText, suggestions) {
  let text = cleanCvText(rawText)
  const accepted = suggestions.filter((s) => s.status === 'accepted')

  for (const s of accepted) {
    if (s.section === 'layout') continue
    if (!s.before_text) {
      text = addSection(text, s.section === 'summary' ? 'Summary' : 'Skills', s.after_text)
      continue
    }
    const found = findInCv(text, s.before_text)
    if (!found) continue
    // add a heading if the CV doesn't have a summary one
    const needsHeading = s.section === 'summary' && !text.split('\n').some((line) => headingType(line) === 'summary')
    text = text.slice(0, found.start) + (needsHeading ? 'Summary\n' : '') + s.after_text + text.slice(found.end)
  }
  const layout = accepted.find((s) => s.section === 'layout')
  return layout ? moveSections(text, layout.before_text, layout.after_text) : text
}

async function scoreAcceptedSuggestions(rawText, suggestions) {
  const text = applySuggestions(rawText, suggestions)

  return scoreCv(text, {
    knownSkills: await knownSkillNames(),
    onePage: isOnePage(rawText)
  }).total
}

// stuff the seeker has to add themselves. calculated each time, no AI, not saved
async function missingContent(rawText) {
  const text = cleanCvText(rawText)
  return findMissing(text, {
    knownSkills: await knownSkillNames(),
    onePage: isOnePage(rawText),
    hasLink: hasWorkLink(text)
  })
}

// CV with all suggestions applied: what's still missing + comparison.
// shown next to the "after" score so it shouldn't ask for things a rewrite already fixed
async function afterAllChanges(rawText, suggestions) {
  const text = applySuggestions(rawText, suggestions.map((s) => ({ ...s, status: 'accepted' })))
  const knownSkills = await knownSkillNames()
  const onePage = isOnePage(rawText)
  const hasLink = hasWorkLink(text)
  return {
    missing: findMissing(text, { knownSkills, onePage, hasLink }),
    comparison: { ...scoreCv(text, { knownSkills, onePage }).comparison, portfolio_link: hasLink, one_page: onePage }
  }
}

// max score they can get: all rewrites + what they add themselves.
// tip points are the best case ("up to +20") and people rarely get all of it,
// so we only count part of it and cap it at REACH_MAX.
// never lower than the score after rewrites
const REACH_SHARE = 0.8
const REACH_MAX = 98
const reachableScore = (potential, missingAfter) => {
  const tips = missingAfter.reduce((sum, m) => sum + (m.points || 0), 0)
  return Math.max(potential, Math.min(REACH_MAX, potential + Math.round(tips * REACH_SHARE)))
}

module.exports = { reviewCv, applySuggestions, missingContent, afterAllChanges, reachableScore, cleanCvText, COMPARISON_LABELS, scoreAcceptedSuggestions }
