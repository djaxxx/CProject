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

const PRODUCT_COLUMNS = `
    id,
    name,
    brand,
    model,
    specs,
    category_id,
    market_price_min,
    market_price_max,
    image_url
`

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
        .select(PRODUCT_COLUMNS, { count: 'exact' })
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
    const { data, error } = await supabase.from('categories').select('id, name, description').order('name')

    if (error) {
        console.error('Error fetching categories:', error)
        return []
    }

    return data
}

export async function getProductById(id: string) {
    const supabase = createClient()
    const { data, error } = await supabase
        .from('products')
        .select(PRODUCT_COLUMNS)
        .eq('id', id)
        .single()

    if (error) {
        console.error('Error fetching product by id:', error)
        return null
    }

    return data as Product
}
