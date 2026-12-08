const { hasWord } = require('./cvParser')

// CV strength score, rule based so the same text always gets the same score.
// max points per section (total 100)
const SECTION_MAX = { summary: 15, projects: 40, skills: 20, education: 15, layout: 10 }

const HEADINGS = {
  summary: ['summary', 'professional summary', 'profile', 'about', 'about me', 'objective', 'career objective'],
  projects: [
    'experience', 'work experience', 'professional experience', 'employment', 'employment history', 'work history',
    'internships', 'projects', 'project', 'academic projects', 'personal projects'
  ],
  skills: ['skills', 'technical skills', 'key skills', 'core skills', 'tools', 'technologies'],
  education: ['education', 'academic background', 'qualifications'],
  low: ['hobbies', 'interests', 'references'],
  certifications:  ['certificates', 'certifications'],
  other: ['languages', 'certificates', 'certifications', 'courses', 'relevant courses', 'activities', 'volunteering', 'awards']
}

const headingText = (line) => line.trim().replace(/:$/, '').trim().toLowerCase()
const headingType = (line) =>
  Object.keys(HEADINGS).find((type) => HEADINGS[type].includes(headingText(line))) || null
// unknown heading like TIMELINE: short line in caps
const looksLikeHeading = (line) => /^[A-Z][A-Z &/]{5,29}:?$/.test(line.trim()) && line.trim().split(/\s+/).length <= 3
const isHeading = (line) => headingType(line) !== null || looksLikeHeading(line)

// abbreviations
const SAME_SKILL = {
  javascript: ['js', 'es6'],
  typescript: ['ts'],
  react: ['reactjs', 'react.js'],
  'node.js': ['node', 'nodejs'],
  postgresql: ['postgres'],
  'c#': ['csharp'],
  'machine learning': ['ml'],
  'ui/ux design': ['ui/ux', 'ux', 'ui']
}
const SHORT_FORMS = new Set(Object.values(SAME_SKILL).flat())

// allows up to 2 words in between ("seeking a full-time opportunity", "I need a job")
const VAGUE_SUMMARY = /(looking for|seeking|need|want)\s+(a |an )?([\w-]+\s+){0,2}(job|position|opportunit|role|career|employment)\w*|(looking for|seeking)\s+(a |an )?([\w-]+\s+){0,2}work\b|hard.?working|highly motivated|team player|fast learner/i
const FIELD_WORDS = /\b(computer science|information (systems|technology)|computer engineering|software|business|accounting|finance|marketing|engineering|graduate|student)\b/i
const ACTION_VERB = /^(built|developed|designed|implemented|created|wrote|led|managed|improved|fixed|used|tested|deployed|analy[sz]ed|automated|maintained|delivered|organi[sz]ed|prepared|supported|launched|reduced|increased|integrated|configured|researched|resolved|inspected|installed|repaired|troubleshot|monitored|documented|coordinated|trained|presented|conducted|contributed|completed|executed|achieved|collaborated|optimi[sz]ed|enhanced|established|programmed|engineered|performed|handled|applied|produced|generated|streamlined|migrated|refactored|modeled|evaluated|utili[sz]ed|participated)\b/i
const EDUCATION_LINE = /\b(bsc|b\.sc|msc|m\.sc|mba|phd|bachelor|master|diploma|university|college|polytechnic)\b|^study\b/i
const EXPERIENCE_LINE = /\b(intern|internship|assistant|developer|engineer|technician|officer|analyst|consultant|accountant|cashier|supervisor|part-time|full-time)\b/i
const BULLET = /^[•\-*–▪·]\s*/
const DEGREE = /\b(bsc|b\.sc|ba|msc|m\.sc|mba|phd|bachelor|master|diploma|degree)\b/i
const YEAR = /\b(19|20)\d{2}\b/
const COURSES = /\b(courses|coursework|modules)\b/i
const DATE = /\b(19|20)\d{2}([-/]\d{1,2})?\b|\b\d{1,2}[-/](19|20)\d{2}\b/g

// guess what a line is about when the heading doesn't say (so TIMELINE still counts as experience/education).
// top of the CV only counts for education, a job title there is what they want not what they did
function lineType(line, underUnknownHeading) {
  if (line.includes('@') || /^i\b/i.test(line)) return null
  if (EDUCATION_LINE.test(line)) return 'education'
  if (underUnknownHeading && EXPERIENCE_LINE.test(line)) return 'projects'
  return null
}

function splitSections(text) {
  const sections = { summary: [], projects: [], skills: [], education: [], low: [], other: [] ,  certifications: []}
  const order = []
  let hasExperience = false
  let current = null
  let lastGuess = null
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
  lines.forEach((line, i) => {
    const known = headingType(line)
    if (known || (i > 0 && looksLikeHeading(line))) {
      current = known
      lastGuess = null
      order.push({ type: known || 'unknown', text: headingText(line) })
      if (known === 'projects' && isExperienceHeading({ type: known, text: headingText(line) })) hasExperience = true
    } else if (current) {
      sections[current].push(line)
    } else if (i > 0) {
      // bullet goes with the line above
      const underUnknownHeading = order.length > 0
      lastGuess = BULLET.test(line) ? lastGuess : lineType(line, underUnknownHeading)
      if (lastGuess) sections[lastGuess].push(line)
      if (lastGuess === 'projects') hasExperience = true
    }
  })
  return { sections, order, hasExperience }
}

function scoreSummary(lines, knownSkills) {
  const text = lines.join(' ')
  const words = text.split(/\s+/).filter(Boolean).length
  const present = lines.length > 0
  const goodLength = words >= 10 && words <= 60
  const notVague = present && !VAGUE_SUMMARY.test(text)
  const specific = FIELD_WORDS.test(text) && knownSkills.some((s) => hasWord(text, s))
  return {
    score: (present ? 4 : 0) + (goodLength ? 3 : 0) + (notVague ? 4 : 0) + (specific ? 4 : 0),
    met: present && goodLength && notVague && specific
  }
}

const isExperienceHeading = (h) => h.type === 'projects' && /experience|employment|work|intern/.test(h.text)

// bullets if there are any, otherwise long lines that aren't title + date
function projectEntries(lines) {
  const bullets = lines.filter((l) => BULLET.test(l))
  return bullets.length ? bullets : lines.filter((l) => l.split(/\s+/).length >= 6 && !YEAR.test(l))
}
const startsWithVerb = (line) => ACTION_VERB.test(line.replace(BULLET, ''))

// numbers that are results (20+ shops), not dates (2025, 2025-06)
const countResults = (text) => (text.replace(DATE, ' ').match(/\d+(?:[.,]\d+)?/g) || []).length

function scoreProjects(lines, knownSkills, hasExperience) {
  if (!lines.length) return { score: 0, met: false }
  const text = lines.join(' ')
  const tools = knownSkills.filter((s) => hasWord(text, s)).length

  const entries = projectEntries(lines)
  const withVerb = entries.filter(startsWithVerb).length
  const verbShare = entries.length ? withVerb / entries.length : 0

  // only the seeker can add these numbers, rewording can't get full marks here
  const results = countResults(text)

  return {
    score:
      5 +
      (hasExperience ? 8 : 0) +
      (tools >= 1 ? 7 : 0) +
      Math.round(verbShare * 10) +
      (results >= 2 ? 10 : results === 1 ? 5 : 0),
    met: tools >= 1
  }
}

const skillItems = (lines) =>
  lines
    .join(',')
    .split(/[,·•|;\n]/)
    .map((s) => s.trim())
    .filter(Boolean)

function isBadlyWritten(item, knownSkills) {
  const lower = item.toLowerCase()
  if (SHORT_FORMS.has(lower)) return true
  // only all lowercase ("react"), "Customer service" is fine
  return item === lower && knownSkills.some((s) => s.toLowerCase() === lower && s !== item)
}

// filler words that don't count as skills. anything else counts,
// even if it's not in our skills table ("Figma", "Financial Analysis")
const GENERIC_SKILLS = new Set([
  'programming', 'coding', 'computers', 'computer', 'computer skills', 'computing', 'technology', 'technologies',
  'it', 'it skills', 'software', 'internet', 'technical skills', 'skills', 'hard working', 'hardworking',
  'fast learner', 'team player', 'microsoft', 'office'
])
const isGenericSkill = (item) => GENERIC_SKILLS.has(item.toLowerCase().replace(/[.:]+$/, '').trim())
const REAL_SKILLS_FOR_FULL_POINTS = 4

function scoreSkills(lines, knownSkills) {
  if (!lines.length) return { score: 0, met: false }
  const items = skillItems(lines)
  const fullNames = !items.some((item) => isBadlyWritten(item, knownSkills))
  const real = items.filter((item) => !isGenericSkill(item)).length
  return {
    // 5 for the section, up to 8 for real skills (2 each), 7 for full names
    score: 5 + Math.min(8, real * 2) + (fullNames ? 7 : 0),
    met: fullNames && real >= REAL_SKILLS_FOR_FULL_POINTS
  }
}

function scoreEducation(lines, allText) {
  const courses = COURSES.test(allText)
  if (!lines.length) return { score: 0, courses }
  const text = lines.join(' ')
  return {
    score: 3 + (DEGREE.test(text) ? 3 : 0) + (YEAR.test(text) ? 3 : 0) + (courses ? 6 : 0),
    courses
  }
}

function scoreLayout(order, sections, onePage) {
  const experience = order.findIndex(isExperienceHeading)
  const education = order.findIndex((h) => h.type === 'education')
  const summaryFirst = order.findIndex((h) => h.type === 'summary') === 0
  const experienceAbove = experience === -1 || education === -1 || experience < education
  return (
    (order.length >= 3 ? 3 : 0) +
    (onePage ? 3 : 0) +
    (summaryFirst ? 2 : 0) +
    (experienceAbove ? 1 : 0) +
    (sections.low.length ? 0 : 1)
  )
}

// returns { total, scores, comparison }. the caller adds the 2 comparison items that need the file
function scoreCv(text, { knownSkills, onePage }) {
  const { sections, order, hasExperience } = splitSections(text)
  const summary = scoreSummary(sections.summary, knownSkills)
  const projects = scoreProjects(sections.projects, knownSkills, hasExperience)
  const skills = scoreSkills(sections.skills, knownSkills)
  const education = scoreEducation(sections.education, text)
  const layout = scoreLayout(order, sections, onePage)

  const scores = {
    summary: summary.score,
    projects: projects.score,
    skills: skills.score,
    education: education.score,
    layout
  }
  return {
    total: Object.values(scores).reduce((sum, n) => sum + n, 0),
    scores,
    comparison: {
      short_summary: summary.met,
      projects_with_tools: projects.met,
      full_skill_names: skills.met,
      relevant_courses: education.courses
    }
  }
}

// text under each summary heading
function summaryParts(text) {
  const parts = []
  let current = null
  text.split('\n').map((l) => l.trim()).filter(Boolean).forEach((line, i) => {
    const type = headingType(line)
    if (type || (i > 0 && looksLikeHeading(line))) {
      current = type === 'summary' ? [] : null
      if (current) parts.push(current)
    } else if (current) {
      current.push(line)
    }
  })
  return parts.map((lines) => lines.join(' ')).filter(Boolean)
}

// problems that rewording can fix. we give these to gemini so it doesn't
// just pick random things. missing info (courses, results) isn't here since rewording can't add it
function findIssues(text, { knownSkills }) {
  const { sections, order } = splitSections(text)
  const issues = []
  const add = (section, problem) => issues.push({ section, problem })

  const summary = sections.summary.join(' ')
  const toolsUsed = knownSkills.filter((s) => hasWord(sections.projects.join(' '), s))
  // summary can mention any tool already in the CV
  const summaryTools = knownSkills.filter((s) => hasWord(`${sections.projects.join(' ')} ${sections.skills.join(' ')}`, s))
  if (!summary) {
    add('summary', "The CV has no summary section. Write one from its facts. If a line already says what they do or want, use that line as before; otherwise leave before empty.")
  } else {
    // some CVs have 2 summary headings (ABOUT ME + OBJECTIVE), each one handled separately
    // because "before" has to come from one place
    const parts = summaryParts(text)
    const noTools = summaryTools.length && !knownSkills.some((s) => hasWord(summary, s))
    parts.forEach((part, i) => {
      // one issue per part with all its problems so it gets one rewrite
      const problems = []
      const vague = part.match(VAGUE_SUMMARY)
      // exact phrase, otherwise the AI keeps it and just adds stuff
      if (vague) problems.push(`it is vague: remove "${vague[0]}" and say what they studied and can do instead`)
      else if (parts.length === 1 && part.split(/\s+/).length < 10) problems.push('it is too short to say anything specific')
      if (i === 0 && noTools) problems.push(`it names no tools, though the CV mentions ${summaryTools.join(', ')}`)
      if (problems.length) {
        const which = parts.length > 1 ? 'This part of the summary' : 'The summary'
        add('summary', `${which} needs fixing: ${problems.join('; ')}. Use exactly this text as before: "${part}"`)
      }
    })
  }

  for (const line of projectEntries(sections.projects)) {
    if (!startsWithVerb(line)) add('projects', `This line doesn't start with a strong verb: "${line}"`)
  }

  const skillsText = sections.skills.join(' ')
  const notListed = toolsUsed.filter((s) => !hasWord(skillsText, s) && !isListedShort(s, skillsText))
  if (!sections.skills.length) {
    if (toolsUsed.length) add('skills', `The CV has no skills section, though it mentions ${toolsUsed.join(', ')}. Write one, with before left empty.`)
  } else {
    const badlyWritten = skillItems(sections.skills).filter((item) => isBadlyWritten(item, knownSkills))
    if (badlyWritten.length) add('skills', `These skills need their full, standard names: ${badlyWritten.join(', ')}`)
    if (notListed.length) add('skills', `The CV mentions these tools but its skills section doesn't list them: ${notListed.join(', ')}`)
  }

  const experience = order.findIndex(isExperienceHeading)
  const education = order.findIndex((h) => h.type === 'education')
  const summaryAt = order.findIndex((h) => h.type === 'summary')
  if (summaryAt > 0) add('layout', 'The summary should be the first section.')
  if (experience !== -1 && education !== -1 && experience > education) add('layout', 'Experience should be above education.')
  return issues
}

// things only the seeker can add (rewording can't make them up). same rules as the score
function findMissing(text, { knownSkills, onePage, hasLink }) {
  const { sections, order, hasExperience } = splitSections(text)
  const missing = []
  const add = (section, advice, points) => missing.push({ section, advice, points })

  // summary problems the rewrites didn't fix, so lost points always have a reason
  if (!sections.summary.length) {
    add('summary', 'Add a short summary at the top: what you studied and the tools you really use.', SECTION_MAX.summary)
  } else {
    const summary = scoreSummary(sections.summary, knownSkills)
    if (summary.score < SECTION_MAX.summary) {
      const summaryText = sections.summary.join(' ')
      const words = summaryText.split(/\s+/).length
      const tips = []
      if (VAGUE_SUMMARY.test(summaryText)) tips.push('remove phrases like "looking for a job"')
      if (words < 10 || words > 60) tips.push('keep it between 10 and 60 words')
      if (!knownSkills.some((s) => hasWord(summaryText, s))) tips.push('name a tool or technical skill you really use')
      if (!FIELD_WORDS.test(summaryText)) tips.push('say what you studied')
      add('summary', `In your summary, ${tips.join(', ') || 'say what you studied and the tools you use'}.`, SECTION_MAX.summary - summary.score)
    }
  }

  if (!sections.projects.length) {
    add('projects', 'Add your projects or coursework: what you built, the tools you used and the result.', 32)
  } else {
    const projects = sections.projects.join(' ')
    const tools = knownSkills.filter((s) => hasWord(projects, s)).length
    const results = countResults(projects)
    if (tools === 0)   add('projects', 'Mention a tool you actually used, if relevant.', 7)
    if (results < 2) add('projects', 'Add numbers that show your results, such as how many people used your work.', results === 1 ? 5 : 10)
  }
  if (!hasExperience) {
    add('projects', 'If you have done an internship, part-time or volunteer work, add it under an Experience heading.', 8)
  }

  if (!sections.skills.length) {
    add('skills', 'Add a Skills section listing the tools and skills you really have, with their full names.', 20)
  } else {
    const items = skillItems(sections.skills)
    const generic = items.filter(isGenericSkill)
    const real = items.length - generic.length
    if (real < REAL_SKILLS_FOR_FULL_POINTS) {
      const advice = generic.length
        ? `Replace general words like "${generic[0]}" with the real tools and skills you know, such as software, languages or methods you use in your field.`
        : 'Add other real tools and skills you know, such as software, languages or methods you use in your field.'
      add('skills', advice, 8 - real * 2)
    } else if (items.length < 8) {
      add('skills', 'Add other relevant skills you genuinely have, if any.', 0)
    }
  }

  if (!sections.education.length) {
    add('education', 'Add an Education section with your degree, university, graduation year and relevant courses.', 15)
  } else {
    const education = sections.education.join(' ')
    if (!DEGREE.test(education)) add('education', 'Write your degree under Education, such as BSc Computer Science.', 3)
    if (!YEAR.test(education)) add('education', 'Write your graduation year, or expected year, under Education.', 3)
    if (!COURSES.test(text)) add('education', 'List the relevant courses you have taken under Education.', 6)
  }

  if (sections.certifications.length) {add(
    'certifications',
    'Check that each certification includes its issuing organization and date, if available.',
    0
  )
  }

  if (order.length < 3) add('layout', 'Use clear section headings, such as Summary, Experience, Projects, Skills and Education.', 3)
  if (!onePage) add('layout', 'Shorten your CV to one page.', 3)
  if (sections.low.length) add('layout', 'Remove sections that employers don\'t need, such as hobbies and references.', 1)
  if (!hasLink) add('projects', 'If you have a GitHub or portfolio, add a link to it.', 0)

  return missing.sort((a, b) => b.points - a.points)
}

// "JS" in skills counts as JavaScript
function isListedShort(skill, skillsText) {
  return (SAME_SKILL[skill.toLowerCase()] || []).some((short) => hasWord(skillsText, short))
}

module.exports = { scoreCv, findIssues, findMissing, isHeading, headingType, SECTION_MAX, SAME_SKILL }
