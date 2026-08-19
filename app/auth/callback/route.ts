import { createClient } from "@/utils/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
    // La route `/auth/callback` est requise par le flux d'authentification
    // server-side du package SSR. Elle échange un code d'autorisation
    // contre la session de l'utilisateur.
    // https://supabase.com/docs/guides/auth/server-side/nextjs
    const requestUrl = new URL(request.url);
    const code = requestUrl.searchParams.get("code");
    const origin = requestUrl.origin;

    if (code) {
        const supabase = createClient();
        // Sécurité : vérifier le résultat de l'échange du code.
        // Si le code est invalide, expiré ou déjà utilisé,
        // rediriger vers /login avec un message d'erreur au lieu
        // d'envoyer l'utilisateur vers /dashboard sans session valide.
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
            console.error('[AUTH_CALLBACK_ERROR]', error.message);
            return NextResponse.redirect(`${origin}/login?message=Authentication+failed`);
        }
    }

    // URL de redirection après le processus de connexion
    return NextResponse.redirect(`${origin}/dashboard`);
}
