import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

/**
 * Middleware Next.js — Point d'entrée sécurité côté edge.
 *
 * Rôles :
 *  1. Rafraîchir le cookie de session à chaque requête (évite l'expiration silencieuse)
 *  2. Bloquer l'accès aux routes protégées pour les utilisateurs non authentifiés
 *
 * Sécurité : on utilise getUser() au lieu de getSession() car getUser()
 * valide le JWT auprès du serveur Supabase, tandis que getSession()
 * fait confiance au JWT local sans vérification serveur.
 */
export async function middleware(request: NextRequest) {
    // Créer une réponse modifiable pour y injecter les cookies mis à jour
    let response = NextResponse.next({
        request: {
            headers: request.headers,
        },
    })

    // Créer un client Supabase adapté au middleware (edge runtime)
    // On lit/écrit les cookies via request/response au lieu de next/headers
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                get(name: string) {
                    return request.cookies.get(name)?.value
                },
                set(name: string, value: string, options: CookieOptions) {
                    // Propager le cookie sur la requête ET la réponse
                    // pour que les Server Components en aval voient la session à jour
                    request.cookies.set({ name, value, ...options })
                    response = NextResponse.next({
                        request: {
                            headers: request.headers,
                        },
                    })
                    response.cookies.set({ name, value, ...options })
                },
                remove(name: string, options: CookieOptions) {
                    request.cookies.set({ name, value: '', ...options })
                    response = NextResponse.next({
                        request: {
                            headers: request.headers,
                        },
                    })
                    response.cookies.set({ name, value: '', ...options })
                },
            },
        }
    )

    // getUser() effectue une vérification côté serveur du JWT,
    // contrairement à getSession() qui fait confiance au token local.
    // Cela empêche toute falsification de session côté client.
    const { data: { user } } = await supabase.auth.getUser()

    // Routes protégées : rediriger vers /login si non authentifié
    const protectedPaths = ['/dashboard', '/sell', '/account']
    const isProtectedRoute = protectedPaths.some(path =>
        request.nextUrl.pathname.startsWith(path)
    )

    if (isProtectedRoute && !user) {
        const redirectUrl = request.nextUrl.clone()
        redirectUrl.pathname = '/login'
        // Conserver l'URL d'origine pour rediriger après connexion
        redirectUrl.searchParams.set('redirectTo', request.nextUrl.pathname)
        return NextResponse.redirect(redirectUrl)
    }

    return response
}

/**
 * Matcher : applique le middleware uniquement aux routes qui en ont besoin.
 * - Routes protégées : /dashboard, /sell, /account
 * - Routes API (sauf webhooks, qui doivent rester accessibles sans session)
 *
 * Exclure les webhooks est critique : Stripe envoie des requêtes POST
 * sans cookie de session, donc le middleware les bloquerait sinon.
 */
export const config = {
    matcher: [
        '/dashboard/:path*',
        '/sell/:path*',
        '/account/:path*',
        '/api/((?!webhooks).*)' // Toutes les routes API sauf /api/webhooks/*
    ],
}
