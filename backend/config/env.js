import dotenv from 'dotenv'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const backendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const envPath = resolve(backendDirectory, '.env')
const isLocalRuntime =
  process.env.NODE_ENV !== 'production' && process.env.VERCEL !== '1'

const result = dotenv.config({
  path: envPath,
  quiet: true,
})

if (result.error && result.error.code !== 'ENOENT') {
  throw result.error
}

if (isLocalRuntime && result.parsed) {
  for (const name of ['DATABASE_URL', 'DIRECT_URL']) {
    if (result.parsed[name]) {
      process.env[name] = result.parsed[name]
    }
  }
}
