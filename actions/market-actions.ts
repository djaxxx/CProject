'use server'

import { createClient } from "@/utils/supabase/server"
import { revalidatePath } from "next/cache"

/**
 * Regex pour valider le format UUID v4.
 * Empêche l'injection SQL via le champ productId en s'assurant
 * que seuls des identifiants au format UUID sont acceptés.
 */
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Liste blanche des conditions acceptées.
 * Empêche l'injection de valeurs arbitraires dans la base de données.
 */
const VALID_CONDITIONS = ['new', 'used_like_new', 'used_good', 'broken'] as const

/**
 * Supprime les balises HTML d'une chaîne pour prévenir les attaques XSS stockées.
 * Les données utilisateur sont nettoyées avant insertion en base.
 */
function stripHtmlTags(input: string): string {
    return input.replace(/<[^>]*>/g, '')
}

export async function createListing(formData: FormData) {
    const supabase = createClient()

    // 1. Vérifier l'authentification
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
        return { error: "Vous devez être connecté pour vendre." }
    }

    // 2. Extraire et valider les entrées utilisateur
    const productId = formData.get("productId") as string
    const priceRaw = Number(formData.get("price"))
    const descriptionRaw = formData.get("description") as string
    const condition = formData.get("condition") as string

    // Validation du format UUID — empêche l'injection via productId
    if (!productId || !UUID_REGEX.test(productId)) {
        return { error: "Identifiant produit invalide." }
    }

    // Validation du prix — empêche les valeurs négatives, NaN, Infinity
    // et les montants déraisonnables (> 50 000€ pour un composant PC)
    if (!priceRaw || isNaN(priceRaw) || !isFinite(priceRaw) || priceRaw <= 0 || priceRaw > 50000) {
        return { error: "Le prix doit être compris entre 0,01€ et 50 000€." }
    }

    // Validation de la description — nettoyage XSS et limite de longueur
    if (!descriptionRaw || typeof descriptionRaw !== 'string') {
        return { error: "La description est obligatoire." }
    }
    const description = stripHtmlTags(descriptionRaw.trim())
    if (description.length < 1 || description.length > 2000) {
        return { error: "La description doit contenir entre 1 et 2000 caractères." }
    }

    // Validation de la condition — liste blanche uniquement
    if (!condition || !VALID_CONDITIONS.includes(condition as typeof VALID_CONDITIONS[number])) {
        return { error: "L'état du produit est invalide." }
    }

    // 3. Arrondir le prix à 2 décimales pour éviter les erreurs de virgule flottante
    const price = Math.round(priceRaw * 100) / 100

    // 4. Insert Listing
    const { error } = await supabase.from("listings").insert({
        user_id: user.id,
        product_id: productId,
        price: price,
        description: `${description}\n\nÉtat: ${condition}`,
        status: "active",
        created_at: new Date().toISOString(),
        title: `Vente ${condition}`
    })

    if (error) {
        console.error("Error creating listing:", error)
        return { error: "Erreur lors de la création de l'annonce." }
    }

    // 5. Revalidate and Return Success (suppression du doublon revalidatePath)
    revalidatePath("/market/community")
    return { success: true }
}
