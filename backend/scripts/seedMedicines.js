import 'dotenv/config'
import prisma from '../config/prisma.js'
import medicines from '../data/medicines.js'

async function seedMedicines() {
  try {
    let added = 0
    let skipped = 0

    for (const medicine of medicines) {
      const existing = await prisma.medicine.findFirst({
        where: {
          name: medicine.name,
          genericName: medicine.genericName,
          strength: medicine.strength,
          dosageForm: medicine.dosageForm,
        },
      })

      if (existing) {
        skipped++
        continue
      }

      await prisma.medicine.create({
        data: {
          ...medicine,
          source: 'demo',
        },
      })

      added++
    }

    console.log('===== SEED SUMMARY =====')
    console.log('Added:', added)
    console.log('Skipped existing:', skipped)
    console.log('Total demo entries:', medicines.length)
  } catch (error) {
    console.error('Medicine seeding failed:', error.message)
    process.exitCode = 1
  } finally {
    await prisma.$disconnect()
  }
}

seedMedicines()
