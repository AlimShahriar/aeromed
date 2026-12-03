
import dotenv from 'dotenv'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

import connectDB from '../config/database.js'
import Medicine from '../models/Medicine.js'

dotenv.config()

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const datasetPath = path.join(
  __dirname,
  '../data/import/BDMedData/allopathic.json'
)

// Convert dataset prices such as "6.00 Tk" into numbers.
// Missing or invalid prices become null.
const parsePrice = (value) => {
  if (!value) return null

  const match = String(value).match(/[\d.]+/)

  if (!match) return null

  const price = Number(match[0])

  return Number.isFinite(price) ? price : null
}

const importBDMedData = async () => {
  try {
    // Connect to MongoDB
    await connectDB()

    // Read the dataset
    if (!fs.existsSync(datasetPath)) {
      throw new Error(`Dataset not found: ${datasetPath}`)
    }

    const records = JSON.parse(
      fs.readFileSync(datasetPath, 'utf8')
    )

    console.log(`Total source records: ${records.length}`)

    // Keep human-use medicines with valid brand and generic names
    const medicines = records.filter((record) => {
      return (
        String(record['Use for'] || '').trim() === 'Human' &&
        String(record['Brand Name'] || '').trim() !== '' &&
        String(record['Generic Name'] || '').trim() !== ''
      )
    })

    console.log(
      `Eligible human-use records: ${medicines.length}`
    )

    // Prepare MongoDB upsert operations
    const operations = medicines.map((record) => {
      const sourceId = `BDMedData-${String(record.SL).trim()}`

      const medicine = {
        name: String(record['Brand Name']).trim(),

        genericName: String(
          record['Generic Name']
        ).trim(),

        strength: String(
          record['Strength'] || ''
        ).trim(),

        dosageForm: String(
          record['Dosage Description'] || 'Other'
        ).trim(),

        category: 'Uncategorized',

        description: '',

        manufacturer: String(
          record['Name of the Pharmaceutical'] ||
          'Unknown manufacturer'
        ).trim(),

        sourceMrp: parsePrice(
          record['Retail Price(TK.)']
        ),

        source: 'BDMedData',

        sourceId,
      }

      return {
        updateOne: {
          filter: { sourceId },

          update: {
            // Refresh information from the source dataset
            $set: medicine,

            // Only apply these defaults when inserting a new record
            $setOnInsert: {
              requiresPrescription: null,
              price: null,
              stockQuantity: 0,
              isActive: true,
            },
          },

          upsert: true,
        },
      }
    })

    // Import in batches of 500
    let inserted = 0
    let updated = 0
    let processed = 0

    for (let i = 0; i < operations.length; i += 500) {
      const batch = operations.slice(i, i + 500)

      const result = await Medicine.bulkWrite(
        batch,
        { ordered: false }
      )

      inserted += result.upsertedCount
      updated += result.modifiedCount

      processed += batch.length

      console.log(
        `Processed ${processed} / ${operations.length}`
      )
    }

    // Final database statistics
    const totalImported = await Medicine.countDocuments({
      source: 'BDMedData',
    })

    const totalDemo = await Medicine.countDocuments({
      source: 'demo',
    })

    console.log('\n========== IMPORT SUMMARY ==========')
    console.log('Source records:', records.length)
    console.log('Eligible records:', medicines.length)
    console.log('Inserted:', inserted)
    console.log('Updated:', updated)
    console.log('Total BDMedData records:', totalImported)
    console.log('Existing demo records:', totalDemo)
    console.log('====================================')

    process.exit(0)
  } catch (error) {
    console.error('\nBDMedData import failed:')
    console.error(error)

    process.exit(1)
  }
}

importBDMedData()
