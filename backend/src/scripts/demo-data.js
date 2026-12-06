// Demo data for the senior presentation.
// Adds open jobs (so the Top 10 is full), applicants for Nakhla Tech, company logos,
// and real PDF files for every CV that has no file on this computer.
// Scores are made by the real scoring code (embeddings + rescoreJob / rescoreSeeker).
// Run once:  node src/scripts/demo-data.js      (stops if the demo data is already there)
// The data is already in the shared database: on another computer run demo-files.js instead,
// it only writes the logo and CV files (backend/uploads/ is not in git).
// Every new account's password is:  Fursa@123
require('dotenv').config()
const fs = require('fs')
const path = require('path')
const bcrypt = require('bcryptjs')
const db = require('../config/db')
const { UPLOADS_DIR } = require('../middleware/upload')
const { renderCv } = require('../services/cvPdf')
const { embedText, aiEnabled } = require('../services/cvAi')
const { saveJobEmbedding, rescoreJob, rescoreSeeker, notifyNewMatches } = require('../services/matching')
const LOGOS = require('./demo-logos')

const PASSWORD = 'Fursa@123'
const AHMED = 'ahmed.ali@example.com'
const NAKHLA = 'hr@nakhlatech.bh'

// ---------- CV text in the same shape as an uploaded CV ----------
function cvText(p) {
  const lines = [
    `${p.first} ${p.last}`,
    `${p.city}, Bahrain | ${p.email} | ${p.phone}`,
    'ABOUT ME',
    p.about,
    'EDUCATION',
    p.degree,
    p.uni,
    'SKILLS',
    ...p.skillLines,
    'PROJECTS'
  ]
  for (const pr of p.projects) lines.push(pr.title, ...pr.bullets.map((b) => `- ${b}`))
  lines.push('EXPERIENCE', ...p.experience, 'LANGUAGES', p.languages)
  return lines.join('\n')
}

// ---------- New job seekers (the applicants) ----------
const SEEKERS = [
  {
    first: 'Maryam', last: 'Abdulla', email: 'maryam.abdulla@example.com', phone: '33112201', city: 'Manama',
    major: 'Computer Science', grad: 'Graduated', years: 1.0, types: ['full_time'], modes: ['onsite', 'hybrid'],
    skills: ['JavaScript', 'React', 'TypeScript', 'HTML', 'CSS', 'Git', 'English'],
    about: 'Frontend developer with one year of experience building React and TypeScript web apps. I care about clean components, accessibility and fast pages.',
    degree: 'Bachelor of Science in Computer Science', uni: 'University of Bahrain, 2021 - 2025 | GPA 3.7 / 4',
    skillLines: ['Frontend: React, TypeScript, JavaScript, HTML, CSS', 'Tools: Git, GitHub, Vite, Figma (handoff)'],
    projects: [
      { title: 'Clinic Booking Portal', bullets: ['Built a React + TypeScript portal where patients book and cancel appointments.', 'Wrote reusable form components with validation and clear error messages.'] },
      { title: 'Expense Tracker', bullets: ['Made a responsive expense tracker with charts and local storage.'] }
    ],
    experience: ['Junior Frontend Developer at Bahrain WebWorks (2025-01 - Present)', '- Build React screens for client dashboards and fix UI bugs reported by QA.'],
    languages: 'Arabic (native), English (fluent)'
  },
  {
    first: 'Hussain', last: 'Ebrahim', email: 'hussain.ebrahim@example.com', phone: '33112202', city: 'Riffa',
    major: 'Computer Science', grad: 'Graduated', years: 0.5, types: ['full_time', 'internship'], modes: ['onsite'],
    skills: ['JavaScript', 'React', 'Node.js', 'Express', 'SQL', 'Git', 'English', 'Arabic'],
    about: 'Computer Science graduate who enjoys full-stack work: React on the frontend and Node.js / Express APIs on the backend.',
    degree: 'Bachelor of Science in Computer Science', uni: 'Bahrain Polytechnic, 2021 - 2025 | GPA 3.5 / 4',
    skillLines: ['Frontend: React, JavaScript', 'Backend: Node.js, Express, SQL (PostgreSQL)', 'Tools: Git'],
    projects: [
      { title: 'Senior Project - Food Truck Finder', bullets: ['Built the React frontend and an Express REST API with PostgreSQL.', 'Added a map view and filters for open trucks near the user.'] }
    ],
    experience: ['Software Development Intern at Gulf Fintech Labs (2025-06 - 2025-12)', '- Built internal admin pages in React and small Express endpoints.'],
    languages: 'Arabic (native), English (fluent)'
  },
  {
    first: 'Layla', last: 'Mansoor', email: 'layla.mansoor@example.com', phone: '33112203', city: 'Muharraq',
    major: 'Information Technology', grad: 'Graduated', years: 0, types: ['full_time'], modes: ['remote', 'hybrid'],
    skills: ['HTML', 'CSS', 'JavaScript', 'Figma', 'UI/UX Design', 'English'],
    about: 'IT graduate who designs in Figma and builds what she designs with HTML, CSS and JavaScript.',
    degree: 'Bachelor of Science in Information Technology', uni: 'University of Bahrain, 2021 - 2025 | GPA 3.6 / 4',
    skillLines: ['Design: Figma, UI/UX Design, wireframes, prototypes', 'Frontend: HTML, CSS, JavaScript'],
    projects: [
      { title: 'Museum Visit App (UX case study)', bullets: ['Designed a ticket booking flow in Figma and tested it with 8 users.', 'Built the landing page with HTML, CSS and JavaScript.'] }
    ],
    experience: ['No full-time experience yet (fresh graduate).'],
    languages: 'Arabic (native), English (fluent)'
  },
  {
    first: 'Yusuf', last: 'Alsayed', email: 'yusuf.alsayed@example.com', phone: '33112204', city: 'Isa Town',
    major: 'Computer Engineering', grad: 'Graduated', years: 0.5, types: [], modes: [],
    skills: ['JavaScript', 'React', 'HTML', 'CSS', 'Python', 'English', 'Arabic'],
    about: 'Computer Engineering graduate who moved into web development. Comfortable with React and Python scripting.',
    degree: 'Bachelor of Science in Computer Engineering', uni: 'University of Bahrain, 2020 - 2025 | GPA 3.2 / 4',
    skillLines: ['Frontend: React, JavaScript, HTML, CSS', 'Other: Python'],
    projects: [
      { title: 'Smart Home Dashboard', bullets: ['Built a React dashboard that shows sensor readings from a Raspberry Pi.'] }
    ],
    experience: ['IT Intern at Batelco (2024-06 - 2024-12)', '- Helped build an internal web form and automate reports with Python.'],
    languages: 'Arabic (native), English (good)'
  },
  {
    first: 'Reem', last: 'Khalil', email: 'reem.khalil@example.com', phone: '33112205', city: 'Manama',
    major: 'Computer Science', grad: 'Final year', years: 0, types: ['internship', 'full_time'], modes: ['hybrid'],
    skills: ['HTML', 'CSS', 'JavaScript', 'Git', 'English'],
    about: 'Final-year Computer Science student looking for my first frontend role. Quick learner, strong with HTML, CSS and JavaScript.',
    degree: 'Bachelor of Science in Computer Science (expected 2026)', uni: 'Arabian Gulf University | GPA 3.8 / 4',
    skillLines: ['Frontend: HTML, CSS, JavaScript', 'Tools: Git'],
    projects: [
      { title: 'University Club Website', bullets: ['Built a responsive website for the coding club with HTML, CSS and JavaScript.'] }
    ],
    experience: ['No work experience yet (student).'],
    languages: 'Arabic (native), English (fluent)'
  },
  {
    first: 'Abbas', last: 'Jawad', email: 'abbas.jawad@example.com', phone: '33112206', city: 'Sitra',
    major: 'Information Systems', grad: 'Graduated', years: 1.5, types: ['full_time'], modes: ['onsite'],
    skills: ['HTML', 'CSS', 'PHP', 'MySQL', 'JavaScript', 'English'],
    about: 'Web developer with 1.5 years building PHP and MySQL websites for small businesses.',
    degree: 'Bachelor of Science in Information Systems', uni: 'Ahlia University, 2019 - 2023',
    skillLines: ['Web: HTML, CSS, JavaScript, PHP', 'Databases: MySQL'],
    projects: [
      { title: 'Restaurant Ordering Site', bullets: ['Built an online menu and ordering site with PHP and MySQL.'] }
    ],
    experience: ['Web Developer at Sitra Media (2023-06 - 2024-12)', '- Built and maintained 10+ client websites.'],
    languages: 'Arabic (native), English (good)'
  },
  {
    first: 'Dana', last: 'Faisal', email: 'dana.faisal@example.com', phone: '33112207', city: 'Hamad Town',
    major: 'Computer Science', grad: 'Graduated', years: 0, types: ['full_time'], modes: ['remote'],
    skills: ['React', 'JavaScript', 'TypeScript', 'Git', 'Figma', 'English'],
    about: 'Computer Science graduate focused on React and TypeScript. I like turning Figma designs into pixel-perfect pages.',
    degree: 'Bachelor of Science in Computer Science', uni: 'University of Bahrain, 2021 - 2025 | GPA 3.4 / 4',
    skillLines: ['Frontend: React, TypeScript, JavaScript', 'Tools: Git, Figma'],
    projects: [
      { title: 'Recipe Finder', bullets: ['Built a React + TypeScript app that searches a public recipes API.', 'Added favourites, dark mode and loading skeletons.'] }
    ],
    experience: ['No work experience yet (fresh graduate).'],
    languages: 'Arabic (native), English (fluent)'
  },
  {
    first: 'Omar', last: 'Saleh', email: 'omar.saleh@example.com', phone: '33112208', city: 'Manama',
    major: 'Business Administration', grad: 'Graduated', years: 0, types: ['full_time'], modes: ['onsite'],
    skills: ['Excel', 'Communication', 'English', 'Arabic', 'HTML'],
    about: 'Business graduate interested in moving into tech. Took an online HTML course.',
    degree: 'Bachelor of Business Administration', uni: 'University of Bahrain, 2021 - 2025',
    skillLines: ['Office: Excel', 'Web: HTML (basic)', 'Soft skills: Communication'],
    projects: [{ title: 'Personal Page', bullets: ['Made a one-page personal website with HTML.'] }],
    experience: ['Sales Assistant at City Centre Bahrain (part-time, 2023 - 2025)'],
    languages: 'Arabic (native), English (good)'
  }
]

// Fuller CVs for the old sample seekers whose CV text is only a stub ("IT student ...")
const OLD_SEEKER_CVS = {
  'zainab@example.com': {
    first: 'Zainab', last: 'Mohammed', email: 'zainab@example.com', phone: '33000003', city: 'Hidd',
    about: 'Final-year IT student who builds responsive websites with React, HTML and CSS.',
    degree: 'Bachelor of Science in Information Technology (expected 2026)', uni: 'University of Bahrain | GPA 3.3 / 4',
    skillLines: ['Frontend: JavaScript, React, HTML, CSS'],
    projects: [{ title: 'Charity Donations Page', bullets: ['Built a React page that lists campaigns and a donation form.'] }],
    experience: ['No work experience yet (student).'], languages: 'Arabic (native), English (good)'
  },
  'ali@example.com': {
    first: 'Ali', last: 'Hasan', email: 'ali@example.com', phone: '33000004', city: 'Muharraq',
    about: 'Computer Engineering graduate with hands-on IT support and networking experience.',
    degree: 'Bachelor of Science in Computer Engineering', uni: 'University of Bahrain, 2020 - 2025',
    skillLines: ['IT: Networking, Customer Service', 'Languages: English, Arabic'],
    projects: [{ title: 'Office Network Setup', bullets: ['Designed and set up a small office network with VLANs and Wi-Fi.'] }],
    experience: ['IT Support Intern at Dilmun IT (2025-06 - 2025-09)'], languages: 'Arabic (native), English (fluent)'
  },
  'sara@example.com': {
    first: 'Sara', last: 'Jaffar', email: 'sara@example.com', phone: '33000005', city: 'Saar',
    about: 'Information Systems graduate who enjoys turning data into clear reports.',
    degree: 'Bachelor of Science in Information Systems', uni: 'Ahlia University, 2021 - 2025',
    skillLines: ['Data: SQL, Excel, Python'],
    projects: [{ title: 'Sales Report', bullets: ['Cleaned a sales dataset with Python and built summary tables in Excel.'] }],
    experience: ['No work experience yet (fresh graduate).'], languages: 'Arabic (native), English (good)'
  },
  'hamad@example.com': {
    first: 'Hamad', last: 'Rashid', email: 'hamad@example.com', phone: '33000006', city: 'Riffa',
    about: 'Final-year business student with retail and customer service experience.',
    degree: 'Bachelor of Business Administration (expected 2026)', uni: 'University of Bahrain',
    skillLines: ['Excel, Customer Service, Communication'],
    projects: [{ title: 'Market Research Project', bullets: ['Surveyed 120 shoppers and presented the results in Excel charts.'] }],
    experience: ['Part-time Retail Assistant (2024 - Present)'], languages: 'Arabic (native), English (good)'
  }
}

// ---------- New companies ----------
const NEW_COMPANIES = [
  {
    user: { first: 'Hasan', last: 'Mahdi', email: 'hr@awaldigital.bh' },
    name: 'Awal Digital', website: 'www.awaldigital.bh', industry: 'Digital Agency', location: 'Manama', phone: '+97317000006',
    about: 'Digital agency that designs and builds websites, apps and e-commerce stores for brands in Bahrain and the GCC.',
    cr: '105678-1', plan: 'Starter', logo: 'awal-digital.svg'
  },
  {
    user: { first: 'Amina', last: 'Yaqoob', email: 'hr@qamarlabs.bh' },
    name: 'Qamar Labs', website: 'www.qamarlabs.bh', industry: 'Software', location: 'Seef', phone: '+97317000007',
    about: 'Product startup building mobile and web apps for education and health, with a remote-friendly team.',
    cr: '106789-1', plan: 'Growth', logo: 'qamar-labs.svg'
  }
]

const LOGO_FOR = {
  'Nakhla Tech': 'nakhla-tech.svg', PearlSoft: 'pearlsoft.svg', 'Dilmun IT': 'dilmun-it.svg', 'Seef Data': 'seef-data.svg'
}

// ---------- New jobs ----------
// skills: [name, required]
const JOBS = [
  // Nakhla Tech
  { key: 'nk_react', company: 'Nakhla Tech', title: 'React Developer', type: 'full_time', mode: 'onsite', location: 'Manama', salary: 550, deadline: '2027-01-20', field: 'Computer Science', mustMajor: false, min: 0, max: 2, created: '2026-11-28',
    description: 'Join our product team to build React web apps for banks, clinics and retailers in Bahrain. You will work closely with our designers and backend developers.',
    responsibilities: 'Build new React screens from Figma designs\nWrite reusable components and keep the UI consistent\nConnect pages to REST APIs and handle loading and errors\nReview pull requests with the team',
    skills: [['JavaScript', true], ['React', true], ['TypeScript', false], ['Git', false], ['CSS', false]] },
  { key: 'nk_remote', company: 'Nakhla Tech', title: 'Frontend Developer (Remote)', type: 'full_time', mode: 'remote', location: 'Manama', salary: 500, deadline: '2027-01-25', field: 'Computer Science', mustMajor: false, min: 0, max: 2, created: '2026-12-01',
    description: 'A fully remote frontend role on our e-commerce platform. You will build fast, responsive pages that work well on phones.',
    responsibilities: 'Build responsive pages with HTML, CSS and JavaScript\nImprove page speed and accessibility\nWork with the design team on new features',
    skills: [['HTML', true], ['CSS', true], ['JavaScript', true], ['React', false], ['Figma', false]] },
  { key: 'nk_web', company: 'Nakhla Tech', title: 'Junior Web Developer', type: 'full_time', mode: 'hybrid', location: 'Manama', salary: 420, deadline: '2027-01-15', field: 'Information Technology', mustMajor: false, min: 0, max: 2, created: '2026-11-24',
    description: 'Build and maintain websites for our small-business clients. Great first job for a fresh graduate.',
    responsibilities: 'Build client websites from templates\nUpdate content and fix layout issues\nHelp clients with small change requests',
    skills: [['HTML', true], ['CSS', true], ['JavaScript', false], ['PHP', false], ['MySQL', false]] },

  // PearlSoft
  { key: 'ps_frontend', company: 'PearlSoft', title: 'Frontend Engineer - Fintech', type: 'full_time', mode: 'onsite', location: 'Seef', salary: 600, deadline: '2027-01-31', field: 'Computer Science', mustMajor: true, min: 0, max: 2, created: '2026-11-20',
    description: 'Build the customer web app of our digital wallet used by thousands of people in Bahrain.',
    responsibilities: 'Build wallet screens in React\nWrite unit tests for components\nWork with security and backend teams',
    skills: [['React', true], ['JavaScript', true], ['TypeScript', false], ['Git', false], ['English', false]] },
  { key: 'ps_fullstack', company: 'PearlSoft', title: 'Junior Full-Stack Developer', type: 'full_time', mode: 'hybrid', location: 'Seef', salary: 580, deadline: '2027-02-05', field: 'Computer Science', mustMajor: false, min: 0, max: 2, created: '2026-11-26',
    description: 'Work on both the React frontend and the Node.js backend of our payments dashboard.',
    responsibilities: 'Build features end to end: React screens and Express APIs\nWrite SQL queries and migrations\nFix bugs reported by customers',
    skills: [['JavaScript', true], ['React', false], ['Node.js', false], ['Express', false], ['SQL', false]] },
  { key: 'ps_java', company: 'PearlSoft', title: 'Backend Developer (Java)', type: 'full_time', mode: 'onsite', location: 'Seef', salary: 650, deadline: '2027-01-28', field: 'Computer Science', mustMajor: false, min: 1, max: 3, created: '2026-11-22',
    description: 'Build secure backend services for our payment products.',
    responsibilities: 'Build REST services in Java\nDesign database tables\nWrite automated tests',
    skills: [['Java', true], ['SQL', true], ['Git', false], ['Linux', false]] },

  // Seef Data (Starter: up to 2 active jobs)
  { key: 'sd_dash', company: 'Seef Data', title: 'Dashboard Frontend Developer', type: 'full_time', mode: 'remote', location: 'Manama', salary: 520, deadline: '2027-01-22', field: 'Computer Science', mustMajor: false, min: 0, max: 2, created: '2026-11-30',
    description: 'Build interactive web dashboards that help our clients understand their data.',
    responsibilities: 'Build charts and tables in React\nWork with data analysts on what to show\nKeep dashboards fast with large data sets',
    skills: [['JavaScript', true], ['React', false], ['SQL', false], ['Power BI', false]] },
  { key: 'sd_analyst', company: 'Seef Data', title: 'Junior Data Analyst', type: 'full_time', mode: 'onsite', location: 'Manama', salary: 480, deadline: '2027-01-18', field: 'Information Systems', mustMajor: false, min: 0, max: 2, created: '2026-11-25',
    description: 'Clean data and build reports for our clients in retail and banking.',
    responsibilities: 'Write SQL queries\nBuild Power BI reports\nPresent findings to clients',
    skills: [['SQL', true], ['Python', true], ['Power BI', false], ['Excel', false]] },

  // Awal Digital (new, Starter: up to 2 active jobs)
  { key: 'aw_frontend', company: 'Awal Digital', title: 'Junior Frontend Developer', type: 'full_time', mode: 'onsite', location: 'Manama', salary: 450, deadline: '2027-01-24', field: 'Computer Science', mustMajor: false, min: 0, max: 1, created: '2026-12-02',
    description: 'Build beautiful websites and landing pages for well-known brands in Bahrain.',
    responsibilities: 'Turn designs into responsive pages\nAdd animations and interactions\nTest on different browsers and phones',
    skills: [['HTML', true], ['CSS', true], ['JavaScript', false], ['React', false], ['Git', false]] },
  { key: 'aw_uiux', company: 'Awal Digital', title: 'UI Developer Intern', type: 'internship', mode: 'hybrid', location: 'Manama', salary: null, deadline: '2027-01-12', field: 'Information Technology', mustMajor: false, min: 0, max: 1, created: '2026-11-29',
    description: 'Three-month paid internship in our design and development team.',
    responsibilities: 'Help build UI components\nPrepare assets from Figma\nJoin client design reviews',
    skills: [['HTML', true], ['CSS', false], ['Figma', false], ['UI/UX Design', false]] },

  // Qamar Labs (new, Growth)
  { key: 'qm_react', company: 'Qamar Labs', title: 'React Developer - EdTech', type: 'full_time', mode: 'remote', location: 'Seef', salary: 560, deadline: '2027-02-01', field: 'Computer Science', mustMajor: false, min: 0, max: 2, created: '2026-12-03',
    description: 'Build the web version of our learning app used by schools across the GCC.',
    responsibilities: 'Build lesson and quiz screens in React\nWork in a small remote team with weekly demos\nWrite clean, tested code',
    skills: [['React', true], ['JavaScript', true], ['HTML', false], ['CSS', false], ['TypeScript', false]] },
  { key: 'qm_grad', company: 'Qamar Labs', title: 'Graduate Software Developer', type: 'full_time', mode: 'onsite', location: 'Seef', salary: 500, deadline: '2027-01-30', field: 'Computer Science', mustMajor: true, min: 0, max: 1, created: '2026-11-27',
    description: 'A graduate program where you rotate between frontend, backend and mobile teams for one year.',
    responsibilities: 'Work on real features in each team\nPair with senior developers\nPresent what you built every month',
    skills: [['Git', true], ['JavaScript', false], ['English', false], ['SQL', false]] },
  { key: 'qm_python', company: 'Qamar Labs', title: 'Python Developer (Health)', type: 'full_time', mode: 'hybrid', location: 'Seef', salary: 600, deadline: '2027-02-10', field: 'Computer Science', mustMajor: false, min: 1, max: 3, created: '2026-12-04',
    description: 'Build backend services for our health app.',
    responsibilities: 'Build APIs in Python\nWork with PostgreSQL\nWrite tests',
    skills: [['Python', true], ['PostgreSQL', true], ['Git', false]] }
]

// ---------- Applications ----------
// status flow is written to application_history; days = days before today it was sent
const APPLICATIONS = [
  // existing Junior Frontend Developer (job 1) at Nakhla Tech: more applicants
  { job: 1, email: 'maryam.abdulla@example.com', status: 'applied', days: 1 },
  { job: 1, email: 'hussain.ebrahim@example.com', status: 'interview', days: 6,
    interview: { at: '2026-12-08 11:00+03', type: 'in_person', where: 'Nakhla Tech office, Manama', note: 'Please bring your laptop to show one of your projects.', status: 'confirmed' } },
  { job: 1, email: 'yusuf.alsayed@example.com', status: 'applied', days: 2 },
  { job: 1, email: 'reem.khalil@example.com', status: 'applied', days: 3 },
  { job: 1, email: 'dana.faisal@example.com', status: 'applied', days: 0 },
  { job: 1, email: 'omar.saleh@example.com', status: 'rejected', days: 8, reason: 'Missing must-have skills: JavaScript and React. A Computer Science degree is also required for this role.' },

  // React Developer
  { job: 'nk_react', email: 'maryam.abdulla@example.com', status: 'shortlisted', days: 5 },
  { job: 'nk_react', email: 'hussain.ebrahim@example.com', status: 'applied', days: 4 },
  { job: 'nk_react', email: 'yusuf.alsayed@example.com', status: 'applied', days: 3 },
  { job: 'nk_react', email: 'dana.faisal@example.com', status: 'applied', days: 1 },
  { job: 'nk_react', email: 'noor@example.com', status: 'applied', days: 2 },
  { job: 'nk_react', email: 'layla.mansoor@example.com', status: 'applied', days: 2 },
  { job: 'nk_react', email: 'zainab@example.com', status: 'applied', days: 0 },

  // Frontend Developer (Remote)
  { job: 'nk_remote', email: 'layla.mansoor@example.com', status: 'shortlisted', days: 4 },
  { job: 'nk_remote', email: 'dana.faisal@example.com', status: 'applied', days: 2 },
  { job: 'nk_remote', email: 'reem.khalil@example.com', status: 'applied', days: 1 },
  { job: 'nk_remote', email: 'fatima@example.com', status: 'applied', days: 3 },
  { job: 'nk_remote', email: 'maryam.abdulla@example.com', status: 'applied', days: 0 },

  // Junior Web Developer
  { job: 'nk_web', email: 'abbas.jawad@example.com', status: 'shortlisted', days: 9 },
  { job: 'nk_web', email: 'layla.mansoor@example.com', status: 'applied', days: 6 },
  { job: 'nk_web', email: 'omar.saleh@example.com', status: 'applied', days: 5 },
  { job: 'nk_web', email: 'reem.khalil@example.com', status: 'applied', days: 2 },

  // Ahmed has an interview invite to answer during the demo
  { job: 'ps_frontend', email: AHMED, status: 'interview', days: 7,
    interview: { at: '2026-12-09 10:00+03', type: 'online', where: 'https://meet.google.com/pearlsoft-interview', note: 'A 30-minute chat about your senior project, then a short React exercise.', status: 'invited' } },
  { job: 'ps_frontend', email: 'maryam.abdulla@example.com', status: 'applied', days: 4 },
  { job: 'ps_fullstack', email: 'hussain.ebrahim@example.com', status: 'shortlisted', days: 5 },
  { job: 'aw_frontend', email: 'layla.mansoor@example.com', status: 'applied', days: 1 },
  { job: 'qm_react', email: 'dana.faisal@example.com', status: 'applied', days: 2 },
  { job: 'sd_dash', email: 'yusuf.alsayed@example.com', status: 'applied', days: 3 }
]

const FLOW = { applied: ['applied'], shortlisted: ['applied', 'shortlisted'], interview: ['applied', 'shortlisted', 'interview'], rejected: ['applied', 'rejected'] }

const daysAgo = (d, hour = 9) => {
  const t = new Date()
  t.setDate(t.getDate() - d)
  t.setHours(hour, (d * 17) % 60, 0, 0)
  return t
}

async function writeCvFile(fileName, text) {
  const buffer = await renderCv(text)
  fs.writeFileSync(path.join(UPLOADS_DIR, 'cv', fileName), buffer)
}

async function saveEmbedding(seekerId, text) {
  if (!aiEnabled()) return
  try {
    const vector = await embedText(text)
    await db.query('UPDATE seeker_profiles SET cv_embedding = $1::vector WHERE user_id = $2', [vector, seekerId])
  } catch (err) {
    console.warn(`  embedding failed for seeker ${seekerId}: ${err.message}`)
  }
}

async function main() {
  const { rows: done } = await db.query('SELECT 1 FROM users WHERE email = $1', [SEEKERS[0].email])
  if (done.length) {
    console.log('Demo data is already in the database. Nothing to do.')
    return
  }

  const hash = await bcrypt.hash(PASSWORD, 10)
  const { rows: skillRows } = await db.query('SELECT id, name FROM skills')
  const skillId = Object.fromEntries(skillRows.map((s) => [s.name, s.id]))
  const { rows: planRows } = await db.query('SELECT id, name, price_bhd_month FROM plans')
  const plan = Object.fromEntries(planRows.map((p) => [p.name, p]))

  // ---------- 1. Logos ----------
  console.log('1. Logos')
  for (const [file, svg] of Object.entries(LOGOS)) fs.writeFileSync(path.join(UPLOADS_DIR, 'logos', file), svg)
  for (const [name, file] of Object.entries(LOGO_FOR)) {
    await db.query('UPDATE companies SET logo_url = $1 WHERE name = $2', [`/uploads/logos/${file}`, name])
  }

  const client = await db.connect()
  const seekerIds = {}
  const newResumes = []
  const jobIds = {}
  try {
    await client.query('BEGIN')

    // ---------- 2. Nakhla Tech → Growth (unlimited jobs + hiring summary) ----------
    console.log('2. Nakhla Tech plan → Growth')
    const { rows: nk } = await client.query(
      `SELECT c.id, c.user_id FROM companies c JOIN users u ON u.id = c.user_id WHERE u.email = $1`, [NAKHLA])
    const nakhla = nk[0]
    await client.query(`UPDATE subscriptions SET status = 'cancelled' WHERE company_id = $1 AND status = 'active'`, [nakhla.id])
    const { rows: sub } = await client.query(
      `INSERT INTO subscriptions (company_id, plan_id, status, started_at, renews_at)
       VALUES ($1, $2, 'active', now() - interval '3 days', now() + interval '27 days') RETURNING id`,
      [nakhla.id, plan.Growth.id])
    const price = Number(plan.Growth.price_bhd_month)
    const vat = Math.round(price * 0.1 * 1000) / 1000
    await client.query(
      `INSERT INTO payments (user_id, subscription_id, item, method, subtotal_bhd, vat_bhd, total_bhd, status, is_simulated, paid_at)
       VALUES ($1, $2, 'plan', 'card', $3, $4, $5, 'paid', true, now() - interval '3 days')`,
      [nakhla.user_id, sub[0].id, price, vat, price + vat])

    // ---------- 3. Job seekers + CVs ----------
    console.log('3. Job seekers')
    for (const s of SEEKERS) {
      const { rows } = await client.query(
        `INSERT INTO users (first_name, last_name, email, password_hash, role, created_at)
         VALUES ($1, $2, $3, $4, 'seeker', now() - interval '20 days') RETURNING id`,
        [s.first, s.last, s.email, hash])
      const id = rows[0].id
      seekerIds[s.email] = id
      await client.query(
        `INSERT INTO seeker_profiles (user_id, phone, major, graduation_status, years_experience, job_types, work_modes)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [id, '+973' + s.phone, s.major, s.grad, s.years, s.types, s.modes])
      for (const name of s.skills) {
        await client.query('INSERT INTO seeker_skills (seeker_id, skill_id) VALUES ($1, $2)', [id, skillId[name]])
      }
      const text = cvText(s)
      const fileName = `demo-${s.first.toLowerCase()}-${s.last.toLowerCase()}.pdf`
      await client.query(
        `INSERT INTO resumes (seeker_id, file_name, file_url, parsed_text, parsed_experience, parsed_languages, is_current, uploaded_at)
         VALUES ($1, $2, $3, $4, $5, $6, true, now() - interval '18 days')`,
        [id, `${s.first}_${s.last}_CV.pdf`, `/uploads/cv/${fileName}`, text, s.experience[0], s.languages.replace(/ \([^)]*\)/g, '')])
      newResumes.push({ fileName, text, id })
    }

    // ---------- 4. New companies ----------
    console.log('4. New companies')
    for (const c of NEW_COMPANIES) {
      const { rows: u } = await client.query(
        `INSERT INTO users (first_name, last_name, email, password_hash, role, created_at)
         VALUES ($1, $2, $3, $4, 'employer', now() - interval '30 days') RETURNING id`,
        [c.user.first, c.user.last, c.user.email, hash])
      const { rows: co } = await client.query(
        `INSERT INTO companies (user_id, name, logo_url, website, industry, location, phone, about, cr_number, status, reviewed_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'approved', now() - interval '28 days') RETURNING id`,
        [u[0].id, c.name, `/uploads/logos/${c.logo}`, c.website, c.industry, c.location, c.phone, c.about, c.cr])
      await client.query(
        `INSERT INTO subscriptions (company_id, plan_id, status, started_at, renews_at)
         VALUES ($1, $2, 'active', now() - interval '10 days', now() + interval '20 days')`,
        [co[0].id, plan[c.plan].id])
    }

    // ---------- 5. Jobs ----------
    console.log('5. Jobs')
    const { rows: companyRows } = await client.query('SELECT id, name FROM companies')
    const companyId = Object.fromEntries(companyRows.map((c) => [c.name, c.id]))
    for (const j of JOBS) {
      const { rows } = await client.query(
        `INSERT INTO jobs (company_id, job_type, work_mode, location, title, description, responsibilities, salary, deadline,
                           field, major_must_have, min_years, max_years, language, status, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'English','open',$14) RETURNING id`,
        [companyId[j.company], j.type, j.mode, j.location, j.title, j.description, j.responsibilities, j.salary, j.deadline,
         j.field, j.mustMajor, j.min, j.max, j.created])
      jobIds[j.key] = rows[0].id
      for (const [name, required] of j.skills) {
        await client.query('INSERT INTO job_skills (job_id, skill_id, is_required) VALUES ($1, $2, $3)', [rows[0].id, skillId[name], required])
      }
    }

    await client.query('COMMIT')
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }

  // ---------- 6. CV files on this computer ----------
  console.log('6. CV PDF files')
  for (const r of newResumes) await writeCvFile(r.fileName, r.text)
  const updatedSeekers = []
  const { rows: oldResumes } = await db.query(
    `SELECT r.id, r.file_url, r.parsed_text, r.is_current, r.seeker_id, u.email
       FROM resumes r JOIN users u ON u.id = r.seeker_id`)
  for (const r of oldResumes) {
    const file = path.join(UPLOADS_DIR, 'cv', path.basename(r.file_url))
    if (fs.existsSync(file)) continue
    let text = r.parsed_text || ''
    const fuller = OLD_SEEKER_CVS[r.email]
    if (text.replace(/\s/g, '').length < 200 && fuller) {
      text = cvText(fuller)
      await db.query('UPDATE resumes SET parsed_text = $1 WHERE id = $2', [text, r.id])
      if (r.is_current) updatedSeekers.push({ id: r.seeker_id, text })
    }
    if (!text.trim()) continue
    await writeCvFile(path.basename(r.file_url), text.replace(/\n-- \d+ of \d+ --\s*$/, ''))
    console.log(`  wrote ${r.file_url} (${r.email})`)
  }

  // ---------- 7. Embeddings + real scores ----------
  console.log('7. Embeddings and scores (this takes a minute)')
  for (const r of newResumes) await saveEmbedding(r.id, r.text)
  for (const s of updatedSeekers) await saveEmbedding(s.id, s.text)
  for (const id of Object.values(jobIds)) {
    await saveJobEmbedding(id).catch((err) => console.warn(`  job embedding failed: ${err.message}`))
  }
  for (const id of Object.values(jobIds)) await rescoreJob(id)
  for (const s of [...newResumes, ...updatedSeekers]) await rescoreSeeker(s.id)

  // ---------- 8. Applications, history, interviews, notifications ----------
  console.log('8. Applications')
  const { rows: people } = await db.query(
    `SELECT u.id, u.email, u.first_name, r.id AS resume_id
       FROM users u JOIN resumes r ON r.seeker_id = u.id AND r.is_current`)
  const person = Object.fromEntries(people.map((p) => [p.email, p]))
  const tx = await db.connect()
  try {
    await tx.query('BEGIN')
    for (const a of APPLICATIONS) {
      const jobId = typeof a.job === 'number' ? a.job : jobIds[a.job]
      const p = person[a.email]
      const { rows: job } = await tx.query(
        `SELECT j.title, c.name AS company, c.user_id AS employer FROM jobs j JOIN companies c ON c.id = j.company_id WHERE j.id = $1`, [jobId])
      const { title, company, employer } = job[0]
      const sent = daysAgo(a.days)
      const { rows: app } = await tx.query(
        `INSERT INTO applications (job_id, seeker_id, resume_id, status, rejection_reason, applied_at)
         VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (job_id, seeker_id) DO NOTHING RETURNING id`,
        [jobId, p.id, p.resume_id, a.status, a.reason || null, sent])
      if (!app.length) continue
      const appId = app[0].id

      const steps = FLOW[a.status]
      for (let i = 0; i < steps.length; i++) {
        const at = new Date(sent.getTime() + i * 26 * 3600 * 1000)
        await tx.query(
          `INSERT INTO application_history (application_id, changed_by, from_status, to_status, changed_at) VALUES ($1, $2, $3, $4, $5)`,
          [appId, i === 0 ? p.id : employer, i === 0 ? null : steps[i - 1], steps[i], at])
      }
      const last = new Date(sent.getTime() + (steps.length - 1) * 26 * 3600 * 1000)

      if (a.status === 'shortlisted') {
        await tx.query(
          `INSERT INTO notifications (user_id, application_id, type, title, message, created_at) VALUES ($1, $2, 'shortlisted', 'You are shortlisted', $3, $4)`,
          [p.id, appId, `${company} shortlisted you for ${title}.`, last])
      }
      if (a.status === 'rejected') {
        await tx.query(
          `INSERT INTO notifications (user_id, application_id, type, title, message, created_at) VALUES ($1, $2, 'rejected', 'Application not successful', $3, $4)`,
          [p.id, appId, `${title} at ${company}. Reason: ${a.reason}`, last])
      }
      if (a.interview) {
        const i = a.interview
        await tx.query(
          `INSERT INTO interviews (application_id, scheduled_at, type, location_or_link, note_to_applicant, status) VALUES ($1, $2, $3, $4, $5, $6)`,
          [appId, i.at, i.type, i.where, i.note, i.status])
        const when = new Date(i.at).toLocaleString('en-GB', { timeZone: 'Asia/Bahrain', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true })
        await tx.query(
          `INSERT INTO notifications (user_id, application_id, type, title, message, created_at) VALUES ($1, $2, 'interview', 'Interview scheduled', $3, $4)`,
          [p.id, appId, `${company} invited you to an interview for ${title} on ${when}.`, last])
        if (i.status === 'confirmed') {
          await tx.query(
            `INSERT INTO notifications (user_id, application_id, type, title, message, created_at) VALUES ($1, $2, 'interview_reply', 'Interview confirmed', $3, $4)`,
            [employer, appId, `${p.first_name} confirmed the interview for ${title}.`, new Date(last.getTime() + 3 * 3600 * 1000)])
        }
      }
    }

    // One "new applicants" notice per Nakhla job (only applicants still waiting for review)
    await tx.query(
      `DELETE FROM notifications n USING users u WHERE n.user_id = u.id AND u.email = $1 AND n.type = 'new_applicants'`, [NAKHLA])
    await tx.query(
      `INSERT INTO notifications (user_id, job_id, type, title, message, created_at)
       SELECT c.user_id, j.id, 'new_applicants',
              COUNT(*) || ' new applicant' || CASE WHEN COUNT(*) > 1 THEN 's' ELSE '' END,
              COUNT(*) || ' new applicant' || CASE WHEN COUNT(*) > 1 THEN 's' ELSE '' END || ' for ' || j.title || '.',
              MAX(a.applied_at)
         FROM applications a JOIN jobs j ON j.id = a.job_id JOIN companies c ON c.id = j.company_id
         JOIN users u ON u.id = c.user_id
        WHERE u.email = $1 AND a.status = 'applied' AND j.status = 'open'
        GROUP BY c.user_id, j.id, j.title`, [NAKHLA])
    await tx.query('COMMIT')
  } catch (err) {
    await tx.query('ROLLBACK')
    throw err
  } finally {
    tx.release()
  }

  // Strong matches → "A new job matches your profile" notifications (skips jobs already applied to)
  for (const id of Object.values(jobIds)) await notifyNewMatches(id)

  // ---------- Summary ----------
  const { rows: top } = await db.query(
    `SELECT j.title, c.name AS company, ms.score, ms.is_qualified, (ms.breakdown->>'cvIncluded') AS cv
       FROM match_scores ms JOIN jobs j ON j.id = ms.job_id JOIN companies c ON c.id = j.company_id
       JOIN users u ON u.id = ms.seeker_id
      WHERE u.email = $1 AND j.status = 'open' AND j.deadline >= CURRENT_DATE
      ORDER BY ms.score DESC`, [AHMED])
  console.log(`\nAhmed's open jobs (${top.filter((t) => t.is_qualified).length} qualified):`)
  console.table(top)
  const { rows: nkJobs } = await db.query(
    `SELECT j.title, COUNT(a.id)::int AS applicants,
            COUNT(a.id) FILTER (WHERE a.status = 'applied')::int AS new
       FROM jobs j JOIN companies c ON c.id = j.company_id JOIN users u ON u.id = c.user_id
       LEFT JOIN applications a ON a.job_id = j.id
      WHERE u.email = $1 GROUP BY j.id ORDER BY j.id`, [NAKHLA])
  console.log('Nakhla Tech jobs:')
  console.table(nkJobs)
}

main()
  .catch((err) => {
    console.error('FAILED:', err)
    process.exitCode = 1
  })
  .finally(() => db.end())
