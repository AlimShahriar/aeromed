import dotenv from 'dotenv'
import connectDB from '../config/database.js'
import Medicine from '../models/Medicine.js'
import medicines from '../data/medicines.js'

dotenv.config()

const seedMedicines = async () => {
  try {
    await connectDB()

    await Medicine.deleteMany({})
    await Medicine.insertMany(medicines)

    console.log(`${medicines.length} medicines added successfully.`)

    process.exit(0)
  } catch (error) {
    console.error('Medicine seeding failed:', error.message)
    process.exit(1)
  }
}

seedMedicines()