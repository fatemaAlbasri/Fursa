// simple csv helper for admin exports
// columns = [{ label, value: (row) => any }]

// date as "2026-11-27" in local time (pg gives DATE as local midnight,
// toISOString() would show the day before in Bahrain)
const day = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

// cells starting with = + - @ get a ' so excel doesn't treat them as formulas
const safe = (value) => {
  if (value == null) return ''
  const text = value instanceof Date ? day(value) : String(value)
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
}

const quote = (text) => (/[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text)

function toCsv(columns, rows) {
  const lines = [
    columns.map((c) => quote(c.label)).join(','),
    ...rows.map((row) => columns.map((c) => quote(safe(c.value(row)))).join(','))
  ]
  // BOM so arabic shows right in excel, CRLF like excel uses
  return '﻿' + lines.join('\r\n') + '\r\n'
}

// send as a download e.g. "fursa-jobs-2026-11-27.csv"
function sendCsv(res, name, csv) {
  const date = day(new Date())
  res.set('Content-Type', 'text/csv; charset=utf-8')
  res.set('Content-Disposition', `attachment; filename="fursa-${name}-${date}.csv"`)
  res.send(csv)
}

module.exports = { toCsv, sendCsv }
