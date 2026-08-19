import test from 'node:test'
import assert from 'node:assert'
import { checkCompatibility } from '../../utils/compatibility'

test('checkCompatibility - should be compatible with an empty rig', () => {
    const newProduct = {
        category_id: 'cpu',
        specs: { socket: 'AM5' }
    }
    const currentRig: any[] = []
    
    const result = checkCompatibility(newProduct, currentRig)
    assert.strictEqual(result.compatible, true)
})

test('checkCompatibility - CPU and Motherboard with same socket should be compatible', () => {
    const newProduct = {
        category_id: 'cpu',
        specs: { socket: 'LGA1700' }
    }
    const currentRig = [
        {
            product: {
                category_id: 'motherboard',
                specs: { socket: 'LGA 1700' } // spaces and case will be normalized
            }
        }
    ]
    
    const result = checkCompatibility(newProduct, currentRig)
    assert.strictEqual(result.compatible, true)
})

test('checkCompatibility - CPU and Motherboard with different sockets should be incompatible', () => {
    const newProduct = {
        category_id: 'cpu',
        specs: { socket: 'AM5' }
    }
    const currentRig = [
        {
            product: {
                category_id: 'motherboard',
                specs: { socket: 'LGA1700' }
            }
        }
    ]
    
    const result = checkCompatibility(newProduct, currentRig)
    assert.strictEqual(result.compatible, false)
    assert.match(result.reason || '', /Incompatible Socket/)
})

test('checkCompatibility - Motherboard and CPU with different sockets should be incompatible', () => {
    const newProduct = {
        category_id: 'motherboard',
        specs: { socket: 'LGA1700' }
    }
    const currentRig = [
        {
            product: {
                category_id: 'cpu',
                specs: { socket: 'AM5' }
            }
        }
    ]
    
    const result = checkCompatibility(newProduct, currentRig)
    assert.strictEqual(result.compatible, false)
    assert.match(result.reason || '', /Incompatible Socket/)
})

test('checkCompatibility - Motherboard and RAM memory types should match', () => {
    // DDR4 Motherboard + DDR4 RAM -> OK
    assert.strictEqual(checkCompatibility(
        { category_id: 'ram', specs: { memory_type: 'DDR4' } },
        [{ product: { category_id: 'motherboard', specs: { memory_type: 'DDR4' } } }]
    ).compatible, true)

    // DDR5 Motherboard + DDR5 RAM -> OK
    assert.strictEqual(checkCompatibility(
        { category_id: 'ram', specs: { memory_type: 'DDR5' } },
        [{ product: { category_id: 'motherboard', specs: { memory_type: 'DDR5' } } }]
    ).compatible, true)

    // DDR4 Motherboard + DDR5 RAM -> Incompatible
    const res1 = checkCompatibility(
        { category_id: 'ram', specs: { memory_type: 'DDR5' } },
        [{ product: { category_id: 'motherboard', specs: { memory_type: 'DDR4' } } }]
    )
    assert.strictEqual(res1.compatible, false)
    assert.strictEqual(res1.reason, "Motherboard only supports DDR4")

    // DDR5 Motherboard + DDR4 RAM -> Incompatible
    const res2 = checkCompatibility(
        { category_id: 'ram', specs: { memory_type: 'DDR4' } },
        [{ product: { category_id: 'motherboard', specs: { memory_type: 'DDR5' } } }]
    )
    assert.strictEqual(res2.compatible, false)
    assert.strictEqual(res2.reason, "Motherboard requires DDR5")
})
