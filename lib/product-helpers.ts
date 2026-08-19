import { Product } from "@/actions/get-products"

export function getKeySpecs(product: Product): string | null {
    const specs = product.specs || {}
    if (product.category_id === 'gpu') return `${specs.memory || '?'}GB ${specs.memory_type || ''}`
    if (product.category_id === 'cpu') return `${specs.cores?.total || '?'} Cores / ${specs.clocks?.performance?.boost || '?'} GHz`
    if (product.category_id === 'ram') return `${specs.capacity || '?'} ${specs.type || ''}`
    if (product.category_id === 'motherboard') return `${specs.socket || '?'} / ${specs.form_factor || ''}`
    if (product.category_id === 'psu') return `${specs.wattage || '?'}W ${specs.efficiency_rating || ''}`
    return null
}

export function formatPrice(price: number | undefined | null): string {
    if (price === undefined || price === null) return 'N/A'
    return new Intl.NumberFormat('fr-FR', {
        style: 'currency',
        currency: 'EUR',
        maximumFractionDigits: 0
    }).format(price)
}
