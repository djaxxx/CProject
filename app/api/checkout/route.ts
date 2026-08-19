import { NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { createClient } from '@/utils/supabase/server'

export async function POST(req: Request) {
    try {
        const { listingId } = await req.json()

        if (!listingId) {
            return new NextResponse('Listing ID is required', { status: 400 })
        }

        const supabase = createClient()

        // Sécurité : getUser() valide le JWT côté serveur Supabase,
        // contrairement à getSession() qui fait confiance au token local
        // et peut être falsifié côté client.
        const { data: { user }, error: authError } = await supabase.auth.getUser()
        if (authError || !user) {
            return new NextResponse('Unauthorized', { status: 401 })
        }

        // Fetch the listing details
        const { data: listing, error } = await supabase
            .from('listings')
            .select('*, product:products(name, image_url)')
            .eq('id', listingId)
            .single()

        if (error || !listing) {
            return new NextResponse('Listing not found', { status: 404 })
        }

        if (listing.status !== 'active') {
            return new NextResponse('Listing is no longer active', { status: 400 })
        }

        // Sécurité : empêcher un utilisateur d'acheter sa propre annonce
        // Cela évite les fraudes (auto-achat pour gonfler les stats, blanchiment, etc.)
        if (listing.user_id === user.id) {
            return new NextResponse('Vous ne pouvez pas acheter votre propre annonce', { status: 400 })
        }

        // Sécurité : utiliser une URL de base configurée côté serveur
        // au lieu de headers().get('origin') qui peut être manipulé par le client.
        // Cela empêche les attaques de type open redirect via le header Origin.
        const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

        // Create Stripe Checkout Session
        const stripeSession = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [
                {
                    price_data: {
                        currency: 'eur',
                        product_data: {
                            name: listing.title,
                            description: listing.description || `Achat du composant ${listing.product?.name}`,
                            images: listing.images?.[0] ? [listing.images[0]] : (listing.product?.image_url ? [listing.product.image_url] : []),
                        },
                        unit_amount: Math.round(listing.price * 100), // Stripe expects cents
                    },
                    quantity: 1,
                },
            ],
            mode: 'payment',
            success_url: `${siteUrl}/market/community?success=true`,
            cancel_url: `${siteUrl}/market/community?canceled=true`,
            metadata: {
                listingId: listing.id,
                buyerId: user.id,
            },
        })

        return NextResponse.json({ url: stripeSession.url })
    } catch (error) {
        console.error('[STRIPE_CHECKOUT_ERROR]', error)
        return new NextResponse('Internal Error', { status: 500 })
    }
}
