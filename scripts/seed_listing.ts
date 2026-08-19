import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Missing Supabase environment variables')
    process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function seedListing() {
    console.log('🚀 Création d\'une annonce de test pour Stripe...')

    // 1. Get a random user
    const { data: users, error: userError } = await supabase.from('profiles').select('id').limit(1)
    if (userError || !users || users.length === 0) {
        console.error('❌ Erreur: Aucun utilisateur trouvé. Veuillez vous connecter une fois pour créer un profil.')
        return
    }
    const userId = users[0].id

    // 2. Get a random product
    const { data: products, error: productError } = await supabase.from('products').select('*').limit(1)
    if (productError || !products || products.length === 0) {
        console.error('❌ Erreur: Aucun produit trouvé. Avez-vous lancé npm run seed:mvp ?')
        return
    }
    const product = products[0]

    // 3. Create a user_item
    const { data: userItem, error: itemError } = await supabase
        .from('user_items')
        .insert({
            user_id: userId,
            product_id: product.id,
            condition: 'used_like_new',
            notes: 'Test item for Stripe checkout',
        })
        .select()
        .single()

    if (itemError) {
        console.error('❌ Erreur création user_item:', itemError)
        return
    }

    // 4. Create a listing
    const { data: listing, error: listingError } = await supabase
        .from('listings')
        .insert({
            user_id: userId,
            product_id: product.id,
            user_item_id: userItem.id,
            title: `[TEST STRIPE] Vends ${product.name}`,
            description: 'Cette annonce est générée automatiquement pour tester le tunnel de paiement Stripe.',
            price: 5.00,
            status: 'active',
        })
        .select()
        .single()

    if (listingError) {
        console.error('❌ Erreur création listing:', listingError)
        return
    }

    console.log(`✅ Annonce de test créée avec succès ! ID: ${listing.id}`)
    console.log(`Tu peux aller sur http://localhost:3000/market/community pour l'acheter.`)
}

seedListing()
