import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import pg from 'pg'

const { Client } = pg

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const ENV_PATH = path.resolve(__dirname, '../.env')
const BACKUPS_ROOT = path.resolve(__dirname, '../backups')

dotenv.config({ path: ENV_PATH, quiet: true })

const FORBIDDEN_SQL_PATTERN =
  /\b(INSERT|UPDATE|DELETE|DROP|ALTER|TRUNCATE|CREATE|GRANT|REVOKE|MERGE|CALL|DO)\b/i

const EXPORT_QUERY = `
SELECT
  id,
  source,
  "sourceId",
  name,
  "genericName",
  "requiresPrescription",
  "isActive",
  price,
  "stockQuantity"
FROM "Medicine"
WHERE "requiresPrescription" IS TRUE
   OR "requiresPrescription" IS FALSE
   OR "requiresPrescription" IS NULL
ORDER BY id ASC
`.trim()

const COLUMN_CHECK_QUERY = `
SELECT column_name
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'Medicine'
  AND column_name IN (
    'id',
    'source',
    'sourceId',
    'name',
    'genericName',
    'requiresPrescription',
    'isActive',
    'price',
    'stockQuantity'
  )
`.trim()

function sanitizeErrorMessage(message) {
  return String(message || 'Unknown error').replace(
    /postgres(?:ql)?:\/\/\S+/gi,
    '[REDACTED_DATABASE_URL]'
  )
}

function assertReadOnlySql(sql) {
  if (!/^SELECT\b/i.test(sql) || FORBIDDEN_SQL_PATTERN.test(sql)) {
    throw new Error('Safety check failed: only read-only SELECT queries are allowed.')
  }
}

function escapeCsvValue(value) {
  if (value === null || value === undefined) {
    return ''
  }

  const text = String(value)

  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }

  return text
}

function toCsv(records) {
  const headers = [
    'id',
    'source',
    'sourceId',
    'name',
    'genericName',
    'requiresPrescription',
    'isActive',
    'price',
    'stockQuantity',
  ]

  const lines = [headers.join(',')]

  for (const record of records) {
    lines.push(headers.map((header) => escapeCsvValue(record[header])).join(','))
  }

  return `${lines.join('\n')}\n`
}

function sha256(content) {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex')
}

async function exportPrescriptionStatusBackup() {
  const connectionString =
    process.env.DATABASE_URL || process.env.DIRECT_URL || ''

  if (!connectionString.trim()) {
    throw new Error(
      'Database connection string is missing. Set DATABASE_URL in backend/.env or environment.'
    )
  }

  assertReadOnlySql(COLUMN_CHECK_QUERY)
  assertReadOnlySql(EXPORT_QUERY)

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
  const exportDir = path.join(BACKUPS_ROOT, `prescription-status-${timestamp}`)

  const client = new Client({ connectionString })
  let inTransaction = false

  try {
    await client.connect()

    // Enforce read-only mode at the PostgreSQL transaction level.
    await client.query('BEGIN READ ONLY')
    inTransaction = true

    const columnResult = await client.query(COLUMN_CHECK_QUERY)
    const availableColumns = new Set(
      columnResult.rows.map((row) => row.column_name)
    )

    if (!availableColumns.has('requiresPrescription')) {
      throw new Error(
        'Column "requiresPrescription" does not exist on "Medicine". Nothing to back up.'
      )
    }

    const result = await client.query(EXPORT_QUERY)
    await client.query('COMMIT')
    inTransaction = false

    const records = result.rows.map((row) => ({
      id: row.id,
      source: row.source,
      sourceId: row.sourceId,
      name: row.name,
      genericName: row.genericName,
      requiresPrescription: row.requiresPrescription,
      isActive: row.isActive,
      price: row.price === null ? null : String(row.price),
      stockQuantity: Number(row.stockQuantity),
    }))

    const counts = {
      total: records.length,
      requiresPrescriptionTrue: 0,
      requiresPrescriptionFalse: 0,
      requiresPrescriptionNull: 0,
    }

    for (const record of records) {
      if (record.requiresPrescription === true) {
        counts.requiresPrescriptionTrue += 1
      } else if (record.requiresPrescription === false) {
        counts.requiresPrescriptionFalse += 1
      } else {
        counts.requiresPrescriptionNull += 1
      }
    }

    fs.mkdirSync(BACKUPS_ROOT, { recursive: true })
    fs.mkdirSync(exportDir, { recursive: false })

    const jsonContent = `${JSON.stringify(records, null, 2)}\n`
    const csvContent = toCsv(records)

    const jsonPath = path.join(exportDir, 'medicines-prescription-backup.json')
    const csvPath = path.join(exportDir, 'medicines-prescription-backup.csv')
    const manifestPath = path.join(exportDir, 'manifest.json')

    fs.writeFileSync(jsonPath, jsonContent, { encoding: 'utf8', flag: 'wx' })
    fs.writeFileSync(csvPath, csvContent, { encoding: 'utf8', flag: 'wx' })

    const manifest = {
      exportedAt: new Date().toISOString(),
      table: 'Medicine',
      fields: [
        'id',
        'source',
        'sourceId',
        'name',
        'genericName',
        'requiresPrescription',
        'isActive',
        'price',
        'stockQuantity',
      ],
      counts,
      files: {
        json: {
          filename: 'medicines-prescription-backup.json',
          sha256: sha256(jsonContent),
          bytes: Buffer.byteLength(jsonContent, 'utf8'),
        },
        csv: {
          filename: 'medicines-prescription-backup.csv',
          sha256: sha256(csvContent),
          bytes: Buffer.byteLength(csvContent, 'utf8'),
        },
      },
    }

    fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, {
      encoding: 'utf8',
      flag: 'wx',
    })

    console.log('===== PRESCRIPTION BACKUP COMPLETE =====')
    console.log('Directory:', path.relative(path.resolve(__dirname, '../..'), exportDir))
    console.log('Total records exported:', counts.total)
    console.log('requiresPrescription = true:', counts.requiresPrescriptionTrue)
    console.log('requiresPrescription = false:', counts.requiresPrescriptionFalse)
    console.log('requiresPrescription = null:', counts.requiresPrescriptionNull)
    console.log('Files: medicines-prescription-backup.json, medicines-prescription-backup.csv, manifest.json')
  } finally {
    if (inTransaction) {
      await client.query('ROLLBACK').catch(() => {})
    }
    await client.end().catch(() => {})
  }
}

exportPrescriptionStatusBackup().catch((error) => {
  console.error('Prescription backup failed:', sanitizeErrorMessage(error.message))
  process.exitCode = 1
})
