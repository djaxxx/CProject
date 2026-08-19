import test from 'node:test'
import assert from 'node:assert'
import { getMultiplier, calculateDepreciatedValue, calculateRigValues } from '../../utils/cotation'

test('cotation - getMultiplier should return correct multiplier coefficients', () => {
    assert.strictEqual(getMultiplier('new'), 1.0)
    assert.strictEqual(getMultiplier('used_like_new'), 0.85)
    assert.strictEqual(getMultiplier('used_good'), 0.65)
    assert.strictEqual(getMultiplier('broken'), 0.15)
    assert.strictEqual(getMultiplier('unknown_state'), 1.0) // fallback
})

test('cotation - calculateDepreciatedValue should apply multiplier properly', () => {
    assert.strictEqual(calculateDepreciatedValue(100, 'new'), 100)
    assert.strictEqual(calculateDepreciatedValue(100, 'used_like_new'), 85)
    assert.strictEqual(calculateDepreciatedValue(200, 'used_good'), 130)
    assert.strictEqual(calculateDepreciatedValue(1000, 'broken'), 150)
})

test('cotation - calculateRigValues should sum values correctly for empty rig', () => {
    const result = calculateRigValues([])
    assert.deepStrictEqual(result, { original: 0, depreciated: 0 })
})

test('cotation - calculateRigValues should sum values correctly for multiple items', () => {
    const items = [
        {
            product: { market_price_min: 100 },
            condition: 'new'
        },
        {
            product: { market_price_min: 200 },
            condition: 'used_good' // 0.65 * 200 = 130
        },
        {
            product: { market_price_min: 1000 },
            condition: 'broken' // 0.15 * 1000 = 150
        }
    ]
    
    const result = calculateRigValues(items)
    assert.strictEqual(result.original, 1300)
    assert.strictEqual(result.depreciated, 100 + 130 + 150) // 380
})
