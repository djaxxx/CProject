'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { Product } from '@/actions/get-products'
import { createClient } from '@/utils/supabase/client'
import { AuthModal } from '@/components/auth/auth-modal'
import { calculateRigValues } from '@/utils/cotation'

const RIG_ITEM_COLUMNS = `
    id,
    created_at,
    condition,
    products (
        id,
        name,
        brand,
        model,
        specs,
        category_id,
        market_price_min,
        market_price_max,
        image_url
    )
`

interface RigItem {
    id: string // user_items.id
    product: Product
    condition: string // 'new' | 'used_like_new' | 'used_good' | 'broken'
    addedAt: number
}

interface RigContextType {
    items: RigItem[]
    addToRig: (product: Product) => void
    removeFromRig: (productId: string) => void
    updateCondition: (itemId: string, condition: string) => void
    clearRig: () => void
    isInRig: (productId: string) => boolean
    totalOriginalValue: number
    totalDepreciatedValue: number
    openAuthModal: () => void
    user: any
}

const RigContext = createContext<RigContextType | undefined>(undefined)

export function RigProvider({ children }: { children: ReactNode }) {
    const [items, setItems] = useState<RigItem[]>([])
    const [user, setUser] = useState<any>(null)
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false)
    const supabase = createClient()

    // 1. Check Auth & Load Initial Data
    useEffect(() => {
        const init = async () => {
            const { data: { user } } = await supabase.auth.getUser()
            setUser(user)

            if (user) {
                // Load from DB
                const { data, error } = await supabase
                    .from('user_items')
                    .select(RIG_ITEM_COLUMNS)
                    .eq('user_id', user.id)

                if (!error && data) {
                    const dbItems: RigItem[] = data.map((item: any) => ({
                        id: item.id,
                        product: item.products, // The joined product data
                        condition: item.condition || 'new',
                        addedAt: new Date(item.created_at).getTime()
                    }))
                    setItems(dbItems)
                }
            } else {
                setItems([])
            }
        }
        init()

        const { data: authListener } = supabase.auth.onAuthStateChange(async (event: string, session: any) => {
            if (event === 'SIGNED_IN' && session?.user) {
                setUser(session.user)
                setIsAuthModalOpen(false) // Close modal on success
                // Reload from DB on sign in
                const { data } = await supabase
                    .from('user_items')
                    .select(RIG_ITEM_COLUMNS)
                    .eq('user_id', session.user.id)

                if (data) {
                    setItems(data.map((item: any) => ({
                        id: item.id,
                        product: item.products,
                        condition: item.condition || 'new',
                        addedAt: new Date(item.created_at).getTime()
                    })))
                }
            } else if (event === 'SIGNED_OUT') {
                setUser(null)
                setItems([]) // Clear
            }
        })

        return () => {
            authListener.subscription.unsubscribe()
        }
    }, [])

    const addToRig = async (product: Product) => {
        if (!user) {
            setIsAuthModalOpen(true)
            return
        }

        // We need the generated ID for optimistic update to work perfectly with condition updates.
        const tempId = `temp_${Date.now()}`
        
        const newItem: RigItem = { id: tempId, product, condition: 'new', addedAt: Date.now() }
        setItems(prev => {
            if (prev.some(item => item.product.id === product.id)) return prev
            return [...prev, newItem]
        })

        // Sync to DB
        const { data, error } = await supabase.from('user_items').insert({
            user_id: user.id,
            product_id: product.id,
            condition: 'new'
        }).select('id').single()

        if (error) {
            console.error('Failed to add to rig DB', error)
        } else if (data) {
            // Update temp ID with real ID
            setItems(prev => prev.map(item => item.id === tempId ? { ...item, id: data.id } : item))
        }
    }

    const removeFromRig = async (productId: string) => {
        if (!user) return

        // Optimistic Update
        setItems(prev => prev.filter(item => item.product.id !== productId))

        // Sync to DB
        const { error } = await supabase
            .from('user_items')
            .delete()
            .eq('user_id', user.id)
            .eq('product_id', productId)

        if (error) {
            console.error('Failed to remove from rig DB', error)
        }
    }

    const updateCondition = async (itemId: string, condition: string) => {
        if (!user) return

        // Optimistic Update
        setItems(prev => prev.map(item => item.id === itemId ? { ...item, condition } : item))

        // Sync to DB
        const { error } = await supabase
            .from('user_items')
            .update({ condition })
            .eq('id', itemId)
            .eq('user_id', user.id)

        if (error) {
            console.error('Failed to update condition in DB', error)
        }
    }

    const clearRig = () => {
        setItems([])
    }

    const isInRig = (productId: string) => {
        return items.some(item => item.product.id === productId)
    }

    const openAuthModal = () => setIsAuthModalOpen(true)

    const { original: totalOriginalValue, depreciated: totalDepreciatedValue } = calculateRigValues(items)

    return (
        <RigContext.Provider value={{ items, addToRig, removeFromRig, updateCondition, clearRig, isInRig, totalOriginalValue, totalDepreciatedValue, openAuthModal, user }}>
            {children}
            <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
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
