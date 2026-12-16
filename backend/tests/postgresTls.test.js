import test from 'node:test'
import assert from 'node:assert/strict'
import { getPostgresSslOptions } from '../config/postgresTls.js'

test('Postgres TLS always verifies certificates', () => {
  assert.deepEqual(getPostgresSslOptions(''), { rejectUnauthorized: true })
})

test('Postgres TLS accepts a PEM CA certificate with escaped newlines', () => {
  assert.deepEqual(
    getPostgresSslOptions('-----BEGIN CERTIFICATE-----\\ntrusted-ca\\n-----END CERTIFICATE-----'),
    {
      rejectUnauthorized: true,
      ca: '-----BEGIN CERTIFICATE-----\ntrusted-ca\n-----END CERTIFICATE-----',
    },
  )
})
