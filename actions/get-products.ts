'use server'

import { createClient } from '@/utils/supabase/server'

export type Product = {
    id: string
    name: string
    brand: string
    model: string
    specs: any
    category_id: string
    market_price_min: number
    market_price_max: number
    image_url: string | null
}

type GetProductsParams = {
    category?: string
    search?: string
    page?: number
    limit?: number
}

export async function getProducts({
    category,
    search,
    page = 1,
    limit = 24,
}: GetProductsParams) {
    const supabase = createClient()
    const from = (page - 1) * limit
    const to = from + limit - 1

    let query = supabase
        .from('products')
        .select('*', { count: 'exact' })
        .range(from, to)

    if (category) {
        query = query.eq('category_id', category)
    }

    if (search) {
        query = query.or(`name.ilike.%${search}%,brand.ilike.%${search}%,model.ilike.%${search}%`)
    }

    const { data, error, count } = await query

    if (error) {
        console.error('Error fetching products:', error)
        throw new Error('Failed to fetch products')
    }

    return {
        products: data as Product[],
        count: count || 0,
        page,
        totalPages: count ? Math.ceil(count / limit) : 0,
    }
}

export async function getCategories() {
    const supabase = createClient()
    const { data, error } = await supabase.from('categories').select('*').order('name')

    if (error) {
        console.error('Error fetching categories:', error)
        return []
    }

    return data
}
