/**
 * Rate limiter in-memory pour le MVP.
 * Utilise une simple Map pour stocker les compteurs par identifiant.
 *
 * Limitation : fonctionne uniquement en single-instance (un seul processus Node).
 * En production, utiliser Redis (Upstash) pour un rate limiting distribué
 * qui fonctionne correctement avec les déploiements serverless/multi-instances.
 */

const rateLimitMap = new Map<string, { count: number; resetTime: number }>()

/**
 * Vérifie si un identifiant (IP, userId, etc.) a dépassé la limite de requêtes.
 *
 * @param identifier - Clé unique (ex: adresse IP, user ID)
 * @param limit      - Nombre max de requêtes autorisées dans la fenêtre
 * @param windowMs   - Durée de la fenêtre en millisecondes (défaut : 60s)
 * @returns { success: boolean, remaining: number }
 */
export function rateLimit(
    identifier: string,
    limit: number = 10,
    windowMs: number = 60000
): { success: boolean; remaining: number } {
    const now = Date.now()
    const entry = rateLimitMap.get(identifier)

    // Nettoyage périodique pour éviter les fuites mémoire
    // On supprime les entrées expirées toutes les 100 vérifications
    if (rateLimitMap.size > 1000) {
        for (const [key, value] of rateLimitMap) {
            if (now > value.resetTime) {
                rateLimitMap.delete(key)
            }
        }
    }

    // Première requête ou fenêtre expirée : réinitialiser le compteur
    if (!entry || now > entry.resetTime) {
        rateLimitMap.set(identifier, {
            count: 1,
            resetTime: now + windowMs,
        })
        return { success: true, remaining: limit - 1 }
    }

    // Incrémenter le compteur et vérifier la limite
    entry.count++

    if (entry.count > limit) {
        // Limite dépassée — bloquer la requête (protection contre le brute-force / DoS)
        return { success: false, remaining: 0 }
    }

    return { success: true, remaining: limit - entry.count }
}
