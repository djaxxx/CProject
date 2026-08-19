export type CompatibilityResult = {
    compatible: boolean
    reason?: string
}

export function checkCompatibility(newProduct: any, currentRig: any[]): CompatibilityResult {
    if (!currentRig || currentRig.length === 0) return { compatible: true } // Nothing to conflict with

    const specs = newProduct.specs || {}
    const category = newProduct.category_id

    // 1. CPU <-> Motherboard Check
    if (category === 'cpu') {
        const motherboard = currentRig.find(item => item.product.category_id === 'motherboard')
        if (motherboard) {
            const mbSocket = motherboard.product.specs?.socket
            const cpuSocket = specs.socket

            // Normalize
            const s1 = (mbSocket || '').toLowerCase().replace(/\s/g, '')
            const s2 = (cpuSocket || '').toLowerCase().replace(/\s/g, '')

            if (s1 && s2 && s1 !== s2) {
                return { compatible: false, reason: `Incompatible Socket: CPU is ${cpuSocket}, MOBO is ${mbSocket}` }
            }
        }
    }

    if (category === 'motherboard') {
        const cpu = currentRig.find(item => item.product.category_id === 'cpu')
        if (cpu) {
            const cpuSocket = cpu.product.specs?.socket
            const mbSocket = specs.socket

            const s1 = (mbSocket || '').toLowerCase().replace(/\s/g, '')
            const s2 = (cpuSocket || '').toLowerCase().replace(/\s/g, '')

            if (s1 && s2 && s1 !== s2) {
                return { compatible: false, reason: `Incompatible Socket: MOBO is ${mbSocket}, CPU is ${cpuSocket}` }
            }
        }
    }

    // 2. RAM <-> Motherboard Check
    if (category === 'ram') {
        const motherboard = currentRig.find(item => item.product.category_id === 'motherboard')
        if (motherboard) {
            const mbMem = motherboard.product.specs?.memory_type
            const ramMem = specs.memory_type

            // Simple check for DDR4/DDR5 string presence
            const isDDR4_MB = (mbMem || '').includes('DDR4')
            const isDDR5_MB = (mbMem || '').includes('DDR5')
            const isDDR4_RAM = (ramMem || '').includes('DDR4')
            const isDDR5_RAM = (ramMem || '').includes('DDR5')

            if (isDDR4_MB && isDDR5_RAM) return { compatible: false, reason: "Motherboard only supports DDR4" }
            if (isDDR5_MB && isDDR4_RAM) return { compatible: false, reason: "Motherboard requires DDR5" }
        }
    }

    return { compatible: true }
}
