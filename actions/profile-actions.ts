'use server'

import { createClient } from "@/utils/supabase/server"
import { revalidatePath } from "next/cache"

/**
 * Regex pour valider le nom d'utilisateur.
 * Seuls les caractères alphanumériques, underscores et tirets sont autorisés.
 * Empêche l'injection de caractères spéciaux ou de code malveillant.
 */
const USERNAME_REGEX = /^[a-zA-Z0-9_-]+$/

/**
 * Supprime les balises HTML pour prévenir les attaques XSS stockées.
 */
function stripHtmlTags(input: string): string {
    return input.replace(/<[^>]*>/g, '')
}

export async function updateRigVisibility(isPublic: boolean) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return { error: "Unauthorized" }

    const { error } = await supabase
        .from('profiles')
        .update({ is_rig_public: isPublic })
        .eq('id', user.id)

    if (error) {
        console.error('Error updating privacy:', error)
        return { error: 'Failed to update settings' }
    }

    revalidatePath('/dashboard')
    revalidatePath(`/user/${user.id}`)
    return { success: true }
}

export async function updateProfile(data: { username: string; bio: string }) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return { error: "Unauthorized" }

    // Validation du nom d'utilisateur
    const username = data.username?.trim()
    if (!username || username.length > 50) {
        return { error: "Le nom d'utilisateur doit contenir entre 1 et 50 caractères." }
    }
    // Caractères autorisés : alphanumériques, underscores, tirets uniquement
    // Empêche l'injection de HTML/JS dans le champ username
    if (!USERNAME_REGEX.test(username)) {
        return { error: "Le nom d'utilisateur ne peut contenir que des lettres, chiffres, tirets et underscores." }
    }

    // Validation et nettoyage de la bio
    // Suppression des balises HTML pour prévenir le XSS stocké
    const bio = stripHtmlTags((data.bio || '').trim())
    if (bio.length > 500) {
        return { error: "La bio ne peut pas dépasser 500 caractères." }
    }

    const { error } = await supabase
        .from('profiles')
        .update({
            username: username,
            bio: bio,
            updated_at: new Date().toISOString()
        })
        .eq('id', user.id)

    if (error) {
        console.error('Error updating profile:', error)
        return { error: 'Failed to update profile' }
    }

    revalidatePath('/dashboard')
    revalidatePath(`/user/${user.id}`)
    return { success: true }
}

export async function getProfile(userId: string) {
    const supabase = createClient()

    // Sécurité : sélectionner uniquement les colonnes nécessaires au lieu de '*'
    // Cela empêche la fuite accidentelle de données sensibles (email, tokens, etc.)
    // qui pourraient être ajoutées à la table profiles dans le futur.
    const { data } = await supabase
        .from('profiles')
        .select('id, username, avatar_url, bio, is_rig_public, created_at')
        .eq('id', userId)
        .single()
    return data
}
