import { NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

export async function POST(req: Request) {
    const body = await req.text()
    const signature = req.headers.get('Stripe-Signature') as string

    let event: Stripe.Event

    try {
        if (!process.env.STRIPE_WEBHOOK_SECRET) {
            throw new Error('Missing STRIPE_WEBHOOK_SECRET')
        }
        event = stripe.webhooks.constructEvent(
            body,
            signature,
            process.env.STRIPE_WEBHOOK_SECRET
        )
    } catch (error: any) {
        console.error(`[WEBHOOK_ERROR]`, error.message)
        // Réponse générique — ne pas exposer les détails d'erreur internes
        // pour empêcher un attaquant de deviner la configuration du webhook
        return new NextResponse('Webhook signature verification failed', { status: 400 })
    }

    const session = event.data.object as Stripe.Checkout.Session

    if (event.type === 'checkout.session.completed') {
        const listingId = session.metadata?.listingId
        
        if (listingId) {
            // Utiliser le Service Role Key pour bypasser les RLS et modifier le statut
            const supabaseAdmin = createClient(
                process.env.NEXT_PUBLIC_SUPABASE_URL!,
                process.env.SUPABASE_SERVICE_ROLE_KEY!
            )

            const { error } = await supabaseAdmin
                .from('listings')
                .update({ status: 'sold' })
                .eq('id', listingId)

            if (error) {
                console.error(`[SUPABASE_UPDATE_ERROR] Failed to update listing ${listingId}:`, error)
                return new NextResponse('Database Update Error', { status: 500 })
            }
            
            console.log(`[WEBHOOK_SUCCESS] Listing ${listingId} marked as sold.`)
        }
    }

    return new NextResponse(null, { status: 200 })
}
