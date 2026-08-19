export function getMultiplier(condition: string): number {
    switch (condition) {
        case 'new': return 1.0
        case 'used_like_new': return 0.85
        case 'used_good': return 0.65
        case 'broken': return 0.15
        default: return 1.0
    }
}

export function calculateDepreciatedValue(originalPrice: number, condition: string): number {
    const price = originalPrice || 0
    return price * getMultiplier(condition)
}

export function calculateRigValues(items: any[]): { original: number, depreciated: number } {
    if (!items || items.length === 0) {
        return { original: 0, depreciated: 0 }
    }

    const original = items.reduce((sum, item) => sum + (item.product?.market_price_min || 0), 0)
    const depreciated = items.reduce((sum, item) => {
        const originalPrice = item.product?.market_price_min || 0
        return sum + calculateDepreciatedValue(originalPrice, item.condition)
    }, 0)

    return { original, depreciated }
}
