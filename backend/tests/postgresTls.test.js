import test from 'node:test'
import assert from 'node:assert/strict'
import {
  getPostgresConnectionString,
  getPostgresSslOptions,
} from '../config/postgresTls.js'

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

test('Postgres connection URLs cannot override the verified CA options', () => {
  assert.equal(
    getPostgresConnectionString(
      'postgresql://db.example.test/postgres?sslmode=require&sslrootcert=%2Ftmp%2Fca.crt&application_name=AeroMed',
    ),
    'postgresql://db.example.test/postgres?application_name=AeroMed',
  )
})

test('Postgres connection URLs without SSL parameters are preserved', () => {
  assert.equal(
    getPostgresConnectionString(
      'postgresql://db.example.test/postgres?application_name=AeroMed',
    ),
    'postgresql://db.example.test/postgres?application_name=AeroMed',
  )
})
