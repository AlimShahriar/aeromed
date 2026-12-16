import './env.js'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client.ts'
import {
  getPostgresConnectionString,
  getPostgresSslOptions,
} from './postgresTls.js'

const adapter = new PrismaPg({
  connectionString: getPostgresConnectionString(process.env.DATABASE_URL),
  max: 1,
  ssl: getPostgresSslOptions(),
})

const prisma = new PrismaClient({
  adapter,
})

export default prisma
