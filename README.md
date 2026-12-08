<div align="center">

<img src="frontend/public/Teal-Key.png" alt="Fursa logo" width="90" />

# Fursa | فرصة

**Every Career, Every Opportunity, Starts with Fursa**

Bridging graduates and employers in Bahrain.<br/>
AI-ranked shortlists for companies, instant CV feedback for job seekers.

![React](https://img.shields.io/badge/React-18-159a9c?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-159a9c?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-183b56?logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-pgvector-183b56?logo=postgresql&logoColor=white)
![Gemini](https://img.shields.io/badge/AI-Gemini-8ed1d1?logo=googlegemini&logoColor=183b56)

<img src="frontend/public/hero-image.png" alt="Fursa preview" width="720" />

</div>

---

## ✨ Features

| 🎓 Job seekers                                            | 🏢 Companies                                    | 🛡️ Admin                                |
| --------------------------------------------------------- | ----------------------------------------------- | --------------------------------------- |
| Sign up with a CV that **auto-fills the form**            | Post jobs with required and nice-to-have skills | Review and approve new companies        |
| **Jobs For You**: jobs ranked by match score              | **AI-ranked applicants** and a Top 10 shortlist | Overview of jobs, seekers and companies |
| **AI CV Optimizer**: strength score + rewrite suggestions | Match reasons for each applicant                | Export lists as CSV and reports as PDF  |
| Download the improved CV as a PDF                         | Bulk actions, interviews and a hiring summary   |                                         |
| Track applications and get notifications                  | Plans: **Free · Starter · Growth**              |                                         |

### 🧠 How matching works

Every seeker gets a score out of **100** for each job:

| Part        | Points | Based on                                                                       |
| ----------- | :----: | ------------------------------------------------------------------------------ |
| Skills      |   60   | Skills that match the job (a required skill counts double)                     |
| CV          |   20   | How close the CV text is to the job description (Gemini embeddings + pgvector) |
| Education   |   10   | Major matches the job's field (a related field gets half)                      |
| Preferences |   5    | Job type and work mode                                                         |
| Experience  |   5    | Years of experience                                                            |

If a part can't be worked out (no CV, no embeddings), it is left out and the score uses the other parts.

---

## 🧰 Tech stack

- **Frontend:** React 18, React Router, Axios, Vite
- **Backend:** Node.js, Express, JWT auth, Multer (uploads), Nodemailer
- **Database:** PostgreSQL (Supabase or local), with `pgvector` for CV embeddings
- **AI:** Google Gemini for CV parsing, CV review and embeddings, with a rule-based fallback
- **PDF:** `pdf-parse` / `word-extractor` to read CVs, `pdfkit` to write them

---

## 🚀 Getting started

### Requirements

- Node.js 18+
- PostgreSQL 14+ (or a free [Supabase](https://supabase.com) project, which already has `pgvector`)
- A Gemini API key (optional, but needed for AI features)

### 1. Clone

```bash
git clone https://github.com/fatemaAlbasri/Fursa.git
cd Fursa
```

### 2. Database

Run the schema, then the test data:

```bash
psql "<your DATABASE_URL>" -f backend/database/schema.sql
psql "<your DATABASE_URL>" -f backend/database/seed.sql
```

> ⚠️ `schema.sql` drops all tables first, so **all data is deleted**.
> Without the `vector` extension the embedding columns are skipped, and the CV part of the score is left out.

### 3. Backend

Create `backend/.env`:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/fursa
DB_SSL=false                     # true for Supabase
JWT_SECRET=change-me
FRONTEND_URL=http://localhost:5173

# Optional
GEMINI_API_KEY=your-key          # AI features (without it, a rule-based parser is used)
SMTP_HOST=smtp.gmail.com         # without it, emails are printed in the console
SMTP_PORT=587
SMTP_USER=you@gmail.com
SMTP_PASS=your-app-password
MAIL_FROM="Fursa <you@gmail.com>"
```

Then:

```bash
cd backend
npm install
npm run dev      # http://localhost:5000
```

Optional: add the demo data (more jobs, applicants, interviews and logos). Run it once, from the `backend` folder:

```bash
node src/scripts/demo-data.js
```

### 4. Frontend

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173
```

### 🔑 Test accounts

> All people, companies, CVs and payments in the test and demo data are made up, for testing only.

Every account's password is **`Fursa@123`**.

| Role       | Email                |
| ---------- | -------------------- |
| Admin      | `admin@fursa.bh`     |
| Company    | `hr@nakhlatech.bh`   |
| Job seeker | `fatima@example.com` |

---

## 📁 Project structure

```
Fursa/
├── backend/
│   ├── database/        # schema.sql, seed.sql
│   └── src/
│       ├── controllers/ # request handlers
│       ├── routes/      # one router per resource
│       ├── services/    # matching, scoring, CV AI, PDFs, plans
│       ├── middleware/  # auth, uploads, rate limits
│       └── scripts/     # demo data and embeddings backfill
└── frontend/
    └── src/
        ├── jobseeker/   # seeker pages
        ├── company/     # company pages
        ├── admin/       # admin dashboard
        └── shared/      # landing, auth, navbar, shared components
```

---

## 🛠️ Useful scripts

| Where    | Command                                   | What it does                              |
| -------- | ----------------------------------------- | ----------------------------------------- |
| backend  | `npm run dev`                             | Start the API with auto-reload            |
| backend  | `npm test`                                | Run the Jest tests                        |
| backend  | `node src/scripts/demo-data.js`           | Add the demo jobs, applicants and logos (once, after seed.sql) |
| backend  | `node src/scripts/backfill-embeddings.js` | Make embeddings for existing CVs and jobs |
| backend  | `node src/scripts/demo-files.js`          | Write the demo logos and CV files locally |
| frontend | `npm run build`                           | Build for production                      |

📖 API docs for auth, CV parsing and the CV optimizer are in [backend/README.md](backend/README.md).

---

## 👥 Team

| Name            | GitHub                                             |
| --------------- | -------------------------------------------------- |
| Fatema Albasri  | [@fatemaAlbasri](https://github.com/fatemaAlbasri) |
| Nawraa Ahmed    | [@NawraaAhmed](https://github.com/NawraaAhmed)     |
| Zainab Mohammed | [@cloudy64](https://github.com/cloudy64)           |

---

## 📬 Contact

- **Website:** [fursabh.com](https://fursabh.com)
- **Email:** [info@fursabh.com](mailto:info@fursabh.com)
- **GitHub:** [github.com/fatemaAlbasri/Fursa](https://github.com/fatemaAlbasri/Fursa)

---

<div align="center">

<img src="frontend/public/Teal-Key.png" alt="Fursa" width="28" />

**Senior Project · University of Bahrain · 2026**

</div>
