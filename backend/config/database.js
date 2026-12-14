import prisma from './prisma.js'

const connectDB = async () => {
  try {
    await prisma.$connect()

    await prisma.$queryRaw`SELECT 1`

    console.log('PostgreSQL connected through Prisma!')
  } catch (error) {
    console.error(`PostgreSQL connection failed: ${error.message}`)
    throw error
  }
}

export default connectDB
