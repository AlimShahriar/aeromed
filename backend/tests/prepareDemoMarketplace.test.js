import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  MAX_DEMO_PRICE,
  MAX_DEMO_STOCK,
  MIN_DEMO_STOCK,
  computeDemoUpdate,
  generatePlausibleDemoPrice,
  isValidDemoStock,
  isValidPrice,
  randomDemoStock,
  resolveDemoPrice,
} from '../scripts/prepareDemoMarketplace.js'

describe('Demo price resolution', () => {
  it('uses existing valid price when present', () => {
    const res = resolveDemoPrice({
      id: 'm1',
      name: 'Paracetamol',
      dosageForm: 'Tablet',
      price: '20.00',
      sourceMrp: '25.00',
    })
    assert.deepEqual(res, { price: '20.00', source: 'existing_price' })
  })

  it('uses valid sourceMrp when price is missing or exceeds checkout limit', () => {
    const missing = resolveDemoPrice({
      id: 'm2',
      name: 'Cetirizine',
      dosageForm: 'Tablet',
      price: null,
      sourceMrp: '35.50',
    })
    assert.deepEqual(missing, { price: '35.50', source: 'source_mrp' })

    const invalid = resolveDemoPrice({
      id: 'm3',
      name: '0.9% Sodium Chloride',
      dosageForm: 'Injection',
      price: '1921921219.00',
      sourceMrp: '120.00',
    })
    assert.deepEqual(invalid, { price: '120.00', source: 'source_mrp' })
  })

  it('generates deterministic plausible BDT price when neither price nor sourceMrp is valid', () => {
    const med = {
      id: 'm4',
      sourceId: 'BDMedData-4493',
      name: '0.9% Sodium Chloride',
      dosageForm: 'Injection',
      price: '1921921219.00',
      sourceMrp: null,
    }
    const first = resolveDemoPrice(med)
    const second = resolveDemoPrice(med)

    assert.equal(first.source, 'generated_demo_price')
    assert.equal(first.price, second.price)
    assert.equal(isValidPrice(first.price), true)
    assert.equal(Number(first.price) <= MAX_DEMO_PRICE, true)
  })
})

describe('Demo stock and idempotent computeDemoUpdate', () => {
  it('generates stock strictly between 5 and 100', () => {
    for (let i = 0; i < 50; i += 1) {
      const stock = randomDemoStock()
      assert.equal(isValidDemoStock(stock), true)
      assert.equal(stock >= MIN_DEMO_STOCK && stock <= MAX_DEMO_STOCK, true)
    }
  })

  it('is idempotent when medicine already has valid price, stock 5..100, and isActive=true', () => {
    const readyMed = {
      id: 'm5',
      sourceId: 'BDMedData-1',
      name: 'Nimocon 500',
      dosageForm: 'Tablet',
      price: '35.00',
      sourceMrp: '35.00',
      stockQuantity: 42,
      isActive: true,
    }

    const plan = computeDemoUpdate(readyMed)
    assert.equal(plan.changed, false)
    assert.equal(plan.price, '35.00')
    assert.equal(plan.stockQuantity, 42)
    assert.equal(plan.isActive, true)
  })

  it('fixes out-of-range stock and invalid prices and marks inactive medicines active', () => {
    const brokenMed = {
      id: 'm6',
      sourceId: 'BDMedData-4493',
      name: '0.9% Sodium Chloride',
      dosageForm: 'Injection',
      price: '1921921219.00',
      sourceMrp: null,
      stockQuantity: 121,
      isActive: false,
    }

    const plan = computeDemoUpdate(brokenMed)
    assert.equal(plan.changed, true)
    assert.equal(isValidPrice(plan.price), true)
    assert.equal(isValidDemoStock(plan.stockQuantity), true)
    assert.equal(plan.isActive, true)
    assert.equal(
      plan.price,
      generatePlausibleDemoPrice(brokenMed)
    )
  })
})
