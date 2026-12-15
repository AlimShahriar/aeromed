import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  MAX_MEDICINE_PRICE,
  updateMedicineInventory,
  validateInventoryUpdatePayload,
} from '../controllers/medicineController.js'

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code
      return this
    },
    json(payload) {
      this.body = payload
      return this
    },
  }
}

describe('validateInventoryUpdatePayload', () => {
  it('accepts valid price, stockQuantity, and isActive values', () => {
    const result = validateInventoryUpdatePayload({
      price: MAX_MEDICINE_PRICE,
      stockQuantity: 25,
      isActive: true,
    })

    assert.deepEqual(result, {
      updates: {
        price: MAX_MEDICINE_PRICE,
        stockQuantity: 25,
        isActive: true,
      },
    })
  })

  it('accepts null and zero prices', () => {
    assert.deepEqual(validateInventoryUpdatePayload({ price: null }), {
      updates: { price: null },
    })
    assert.deepEqual(validateInventoryUpdatePayload({ price: 0 }), {
      updates: { price: 0 },
    })
  })

  it('rejects requiresPrescription and other disallowed fields', () => {
    const result = validateInventoryUpdatePayload({
      requiresPrescription: false,
    })

    assert.equal(
      result.error,
      'Field "requiresPrescription" cannot be updated here.'
    )
  })

  it('rejects negative, non-finite, string, and excessive prices', () => {
    assert.match(
      validateInventoryUpdatePayload({ price: -1 }).error,
      /up to 99999999\.99/
    )
    assert.match(
      validateInventoryUpdatePayload({ price: Number.NaN }).error,
      /up to 99999999\.99/
    )
    assert.match(
      validateInventoryUpdatePayload({ price: '50' }).error,
      /up to 99999999\.99/
    )
    assert.match(
      validateInventoryUpdatePayload({ price: 1921921219 }).error,
      /up to 99999999\.99/
    )
    assert.match(
      validateInventoryUpdatePayload({ price: 100000000 }).error,
      /up to 99999999\.99/
    )
  })

  it('rejects negative or non-integer stockQuantity and non-boolean isActive', () => {
    assert.equal(
      validateInventoryUpdatePayload({ stockQuantity: -1 }).error,
      'Stock quantity must be a non-negative integer.'
    )
    assert.equal(
      validateInventoryUpdatePayload({ stockQuantity: 2.5 }).error,
      'Stock quantity must be a non-negative integer.'
    )
    assert.equal(
      validateInventoryUpdatePayload({ isActive: 'true' }).error,
      'isActive must be true or false.'
    )
  })
})

describe('updateMedicineInventory controller validation', () => {
  it('returns HTTP 400 when price exceeds MAX_MEDICINE_PRICE', async () => {
    const req = {
      params: { id: 'med-1' },
      body: { price: 1921921219 },
    }
    const res = createMockRes()

    await updateMedicineInventory(req, res)

    assert.equal(res.statusCode, 400)
    assert.match(res.body.message, /99999999\.99/)
  })

  it('returns HTTP 400 when requiresPrescription is submitted', async () => {
    const req = {
      params: { id: 'med-1' },
      body: { requiresPrescription: true },
    }
    const res = createMockRes()

    await updateMedicineInventory(req, res)

    assert.equal(res.statusCode, 400)
    assert.equal(
      res.body.message,
      'Field "requiresPrescription" cannot be updated here.'
    )
  })
})
