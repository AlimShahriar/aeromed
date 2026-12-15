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

export const MAX_DEMO_PRICE = 99999999.99
export const MIN_DEMO_STOCK = 5
export const MAX_DEMO_STOCK = 100
const BATCH_SIZE = 1000

const DOSAGE_PRICE_RANGES = [
  { pattern: /(inhaler|spray|nebuli|respule)/i, min: 150, max: 650 },
  { pattern: /(injection|infusion|iv\b|vial|syringe|ampoule)/i, min: 60, max: 950 },
  { pattern: /(syrup|suspension|solution|drops|elixir|liquid)/i, min: 45, max: 280 },
  { pattern: /(cream|ointment|gel|lotion|paste)/i, min: 35, max: 220 },
  { pattern: /(powder|sachet|granule)/i, min: 10, max: 120 },
  { pattern: /(suppository|pessary)/i, min: 15, max: 95 },
  { pattern: /(tablet|capsule|caplet|pill|lozenge)/i, min: 5, max: 85 },
]

export function isValidPrice(value) {
  if (value === null || value === undefined || value === '') return false
  const num = Number(value)
  return Number.isFinite(num) && num > 0 && num <= MAX_DEMO_PRICE
}

export function isValidDemoStock(value) {
  return (
    Number.isInteger(value) &&
    value >= MIN_DEMO_STOCK &&
    value <= MAX_DEMO_STOCK
  )
}

export function generatePlausibleDemoPrice({ id, sourceId, name, dosageForm }) {
  const formText = String(dosageForm || '')
  const matched = DOSAGE_PRICE_RANGES.find((rule) => rule.pattern.test(formText))
  const min = matched ? matched.min : 20
  const max = matched ? matched.max : 350

  // Deterministic seed from medicine identifiers so re-runs stay consistent.
  const seed = `${sourceId || ''}:${id || ''}:${name || ''}`
  const hash = crypto.createHash('sha256').update(seed).digest()
  const unit = hash.readUInt32BE(0) / 0xffffffff
  const raw = min + unit * (max - min)
  const rounded = Math.round(raw * 2) / 2

  return Math.min(Math.max(rounded, 1), MAX_DEMO_PRICE).toFixed(2)
}

export function resolveDemoPrice(medicine) {
  if (isValidPrice(medicine.price)) {
    return {
      price: Number(medicine.price).toFixed(2),
      source: 'existing_price',
    }
  }

  if (isValidPrice(medicine.sourceMrp)) {
    return {
      price: Number(medicine.sourceMrp).toFixed(2),
      source: 'source_mrp',
    }
  }

  return {
    price: generatePlausibleDemoPrice(medicine),
    source: 'generated_demo_price',
  }
}

export function randomDemoStock(min = MIN_DEMO_STOCK, max = MAX_DEMO_STOCK) {
  return crypto.randomInt(min, max + 1)
}

export function resolveDemoStock(currentStock, { restock = false } = {}) {
  const parsed = Number(currentStock)
  if (!restock && isValidDemoStock(parsed)) {
    return parsed
  }
  return randomDemoStock()
}

export function computeDemoUpdate(
  medicine,
  { restock = false, reprice = false } = {}
) {
  let nextPriceInfo
  if (reprice) {
    if (isValidPrice(medicine.sourceMrp)) {
      nextPriceInfo = {
        price: Number(medicine.sourceMrp).toFixed(2),
        source: 'source_mrp',
      }
    } else {
      nextPriceInfo = {
        price: generatePlausibleDemoPrice(medicine),
        source: 'generated_demo_price',
      }
    }
  } else {
    nextPriceInfo = resolveDemoPrice(medicine)
  }

  const nextStock = resolveDemoStock(medicine.stockQuantity, { restock })
  const nextIsActive = true

  const currentPriceStr =
    medicine.price === null || medicine.price === undefined
      ? null
      : Number(medicine.price).toFixed(2)

  const changed =
    currentPriceStr !== nextPriceInfo.price ||
    Number(medicine.stockQuantity) !== nextStock ||
    medicine.isActive !== nextIsActive

  return {
    id: medicine.id,
    price: nextPriceInfo.price,
    priceSource: nextPriceInfo.source,
    stockQuantity: nextStock,
    isActive: nextIsActive,
    changed,
  }
}

function sanitizeErrorMessage(message) {
  return String(message || 'Unknown error').replace(
    /postgres(?:ql)?:\/\/\S+/gi,
    '[REDACTED_DATABASE_URL]'
  )
}

function parseArgs(argv = []) {
  return {
    execute: argv.includes('--execute'),
    restock: argv.includes('--restock'),
    reprice: argv.includes('--reprice'),
    skipBackup: argv.includes('--skip-backup'),
  }
}

async function writeBackup(rows) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
  const backupDir = path.join(BACKUPS_ROOT, `demo-prep-${timestamp}`)
  fs.mkdirSync(BACKUPS_ROOT, { recursive: true })
  fs.mkdirSync(backupDir, { recursive: false })

  const backupPath = path.join(backupDir, 'medicines-before-demo-prep.json')
  fs.writeFileSync(backupPath, `${JSON.stringify(rows, null, 2)}\n`, {
    encoding: 'utf8',
    flag: 'wx',
  })

  return path.relative(path.resolve(__dirname, '../..'), backupPath)
}

async function main() {
  const options = parseArgs(process.argv.slice(2))
  const connectionString =
    process.env.DIRECT_URL || process.env.DATABASE_URL || ''

  if (!connectionString.trim()) {
    throw new Error('DATABASE_URL or DIRECT_URL is missing.')
  }

  const client = new Client({ connectionString })

  try {
    await client.connect()

    const { rows } = await client.query(`
      SELECT
        id,
        "sourceId",
        name,
        "genericName",
        "dosageForm",
        price,
        "sourceMrp",
        "stockQuantity",
        "isActive"
      FROM "Medicine"
      ORDER BY id ASC
    `)

    let backupRelPath = null
    if (options.execute && !options.skipBackup) {
      backupRelPath = await writeBackup(rows)
    }

    const updates = []
    const stats = {
      total: rows.length,
      toUpdate: 0,
      unchanged: 0,
      priceFromExisting: 0,
      priceFromSourceMrp: 0,
      priceGeneratedDemo: 0,
    }

    for (const row of rows) {
      const plan = computeDemoUpdate(row, options)

      if (plan.priceSource === 'existing_price') stats.priceFromExisting += 1
      else if (plan.priceSource === 'source_mrp') stats.priceFromSourceMrp += 1
      else stats.priceGeneratedDemo += 1

      if (plan.changed) {
        stats.toUpdate += 1
        updates.push(plan)
      } else {
        stats.unchanged += 1
      }
    }

    if (options.execute && updates.length > 0) {
      await client.query('BEGIN')
      try {
        for (let i = 0; i < updates.length; i += BATCH_SIZE) {
          const batch = updates.slice(i, i + BATCH_SIZE)
          const ids = batch.map((u) => u.id)
          const prices = batch.map((u) => u.price)
          const stocks = batch.map((u) => u.stockQuantity)

          await client.query(
            `
            UPDATE "Medicine" AS m
            SET
              price = v.price::numeric(14, 2),
              "stockQuantity" = v.stock_qty::integer,
              "isActive" = true,
              "updatedAt" = NOW()
            FROM UNNEST($1::text[], $2::numeric[], $3::int[])
              AS v(id, price, stock_qty)
            WHERE m.id = v.id
            `,
            [ids, prices, stocks]
          )
        }
        await client.query('COMMIT')
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {})
        throw err
      }
    }

    console.log('===== DEMO MARKETPLACE PREPARATION =====')
    console.log('Mode:', options.execute ? 'EXECUTED' : 'DRY RUN')
    if (backupRelPath) {
      console.log('Pre-update backup:', backupRelPath)
    }
    console.log('Total medicines scanned:', stats.total)
    console.log('Medicines updated:', stats.toUpdate)
    console.log('Medicines already ready (unchanged):', stats.unchanged)
    console.log('Price source - existing valid price:', stats.priceFromExisting)
    console.log('Price source - valid sourceMrp:', stats.priceFromSourceMrp)
    console.log('Price source - generated demo BDT:', stats.priceGeneratedDemo)
  } finally {
    await client.end().catch(() => {})
  }
}

function isDirectExecution() {
  if (!process.argv[1]) return false
  return path.resolve(process.argv[1]) === __filename
}

if (isDirectExecution()) {
  main().catch((error) => {
    console.error(
      'Demo marketplace preparation failed:',
      sanitizeErrorMessage(error?.message)
    )
    process.exitCode = 1
  })
}
