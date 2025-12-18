'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { Product } from '@/actions/get-products'

interface RigItem {
    product: Product
    addedAt: number
}

interface RigContextType {
    items: RigItem[]
    addToRig: (product: Product) => void
    removeFromRig: (productId: string) => void
    clearRig: () => void
    isInRig: (productId: string) => boolean
    totalValue: number
}

const RigContext = createContext<RigContextType | undefined>(undefined)

export function RigProvider({ children }: { children: ReactNode }) {
    const [items, setItems] = useState<RigItem[]>([])

    // Load from localStorage on mount
    useEffect(() => {
        const savedRig = localStorage.getItem('rig-market-cart')
        if (savedRig) {
            try {
                setItems(JSON.parse(savedRig))
            } catch (e) {
                console.error('Failed to parse rig from localStorage', e)
            }
        }
    }, [])

    // Save to localStorage on change
    useEffect(() => {
        localStorage.setItem('rig-market-cart', JSON.stringify(items))
    }, [items])

    const addToRig = (product: Product) => {
        setItems(prev => {
            if (prev.some(item => item.product.id === product.id)) return prev
            return [...prev, { product, addedAt: Date.now() }]
        })
    }

    const removeFromRig = (productId: string) => {
        setItems(prev => prev.filter(item => item.product.id !== productId))
    }

    const clearRig = () => {
        setItems([])
    }

    const isInRig = (productId: string) => {
        return items.some(item => item.product.id === productId)
    }

    const totalValue = items.reduce((sum, item) => sum + (item.product.market_price_min || 0), 0)

    return (
        <RigContext.Provider value={{ items, addToRig, removeFromRig, clearRig, isInRig, totalValue }}>
            {children}
        </RigContext.Provider>
    )
}

export function useRig() {
    const context = useContext(RigContext)
    if (context === undefined) {
        throw new Error('useRig must be used within a RigProvider')
    }
    return context
}
