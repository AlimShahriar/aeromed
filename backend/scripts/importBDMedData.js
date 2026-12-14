import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import prisma from '../config/prisma.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const datasetPath = path.join(
  __dirname,
  '../data/import/BDMedData/allopathic.json'
)

const BATCH_SIZE = 500

function parsePrice(value) {
  if (!value) return null

  const match = String(value).match(/[\d.]+/)
  if (!match) return null

  const price = Number(match[0])
  return Number.isFinite(price) ? price : null
}

async function importBDMedData() {
  try {
    if (!fs.existsSync(datasetPath)) {
      throw new Error(`Dataset not found: ${datasetPath}`)
    }

    const records = JSON.parse(fs.readFileSync(datasetPath, 'utf8'))

    const medicines = records.filter((record) =>
      String(record['Use for'] || '').trim() === 'Human' &&
      String(record['Brand Name'] || '').trim() !== '' &&
      String(record['Generic Name'] || '').trim() !== ''
    )

    console.log('Source records:', records.length)
    console.log('Eligible records:', medicines.length)

    let inserted = 0
    let updated = 0
    let processed = 0

    for (let i = 0; i < medicines.length; i += BATCH_SIZE) {
      const batch = medicines.slice(i, i + BATCH_SIZE)

      const sourceIds = batch.map(
        (record) => `BDMedData-${String(record.SL).trim()}`
      )

      const existing = await prisma.medicine.findMany({
        where: { sourceId: { in: sourceIds } },
        select: { sourceId: true },
      })

      const existingIds = new Set(
        existing.map((medicine) => medicine.sourceId)
      )

      for (const record of batch) {
        const sourceId = `BDMedData-${String(record.SL).trim()}`

        const data = {
          name: String(record['Brand Name']).trim(),
          genericName: String(record['Generic Name']).trim(),
          strength: String(record['Strength'] || '').trim(),
          dosageForm: String(record['Dosage Description'] || 'Other').trim(),
          category: 'Uncategorized',
          description: '',
          manufacturer: String(
            record['Name of the Pharmaceutical'] ||
            'Unknown manufacturer'
          ).trim(),
          sourceMrp: parsePrice(record['Retail Price(TK.)']),
          source: 'BDMedData',
          sourceId,
        }

        await prisma.medicine.upsert({
          where: { sourceId },
          update: data,
          create: {
            ...data,
            requiresPrescription: null,
            price: null,
            stockQuantity: 0,
            isActive: true,
          },
        })

        if (existingIds.has(sourceId)) {
          updated++
        } else {
          inserted++
        }
      }

      processed += batch.length
      console.log(`Processed ${processed} / ${medicines.length}`)
    }

    const [totalImported, totalDemo] = await Promise.all([
      prisma.medicine.count({ where: { source: 'BDMedData' } }),
      prisma.medicine.count({ where: { source: 'demo' } }),
    ])

    console.log('\n========== IMPORT SUMMARY ==========')
    console.log('Inserted:', inserted)
    console.log('Updated:', updated)
    console.log('Total BDMedData records:', totalImported)
    console.log('Existing demo records:', totalDemo)
    console.log('====================================')
  } catch (error) {
    console.error('BDMedData import failed:', error)
    process.exitCode = 1
  } finally {
    await prisma.$disconnect()
  }
}

importBDMedData()
