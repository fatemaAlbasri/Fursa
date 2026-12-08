import { useState } from 'react'
import { companyInitial } from '../../shared/utils/jobFormat.js'

// Logos are saved as "/uploads/logo/..." on the backend server (not under /api)
const SERVER = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '')

// company logo, or the first letter in a coloured box (colour comes from the company id)
export default function CompanyLogo({ job, className }) {
  const [broken, setBroken] = useState(false)

  if (job.company_logo && !broken) {
    return <img src={SERVER + job.company_logo} alt="" className={className} onError={() => setBroken(true)} />
  }

  const color = Number.isInteger(job.company_id) ? job.company_id % 4 : 0
  return <span className={`${className} ${className}--${color}`}>{companyInitial(job.company_name)}</span>
}
