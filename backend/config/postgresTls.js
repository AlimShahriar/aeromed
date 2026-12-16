import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const backendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const localCaPath = resolve(backendDirectory, 'certs/supabase-ca.crt')
const isProductionRuntime =
  process.env.NODE_ENV === 'production' || process.env.VERCEL === '1'

function getConfiguredCaCertificate() {
  const configured = process.env.DATABASE_CA_CERT?.trim()
  if (configured) return configured
  if (isProductionRuntime || !existsSync(localCaPath)) return undefined

  return readFileSync(localCaPath, 'utf8')
}

export function getPostgresSslOptions(
  caCertificate = getConfiguredCaCertificate(),
) {
  const ca = caCertificate?.trim().replace(/\\n/g, '\n')

  return {
    rejectUnauthorized: true,
    ...(ca ? { ca } : {}),
  }
}

export function getPostgresConnectionString(connectionString) {
  if (!connectionString) return connectionString

  const url = new URL(connectionString)
  // node-postgres reparses ssl* URL parameters after options, replacing this trusted CA.
  for (const key of [...url.searchParams.keys()]) {
    if (key.toLowerCase().startsWith('ssl')) {
      url.searchParams.delete(key)
    }
  }

  return url.toString()
}
