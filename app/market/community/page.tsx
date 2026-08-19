import { createClient } from "@/utils/supabase/server"
import { ListingCard } from "@/components/ListingCard"
import { User } from "lucide-react"

export const dynamic = 'force-dynamic'

export default async function CommunityPage() {
    const supabase = createClient()

    // Fetch active listings with related product and seller info
    const { data: listings, error } = await supabase
        .from('listings')
        .select(`
            id,
            title,
            price,
            description,
            images,
            product:products(image_url, brand, name, category_id, specs),
            seller:profiles(id, username, avatar_url)
        `)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(48)

    if (error) {
        console.error("Error fetching listings:", error)
        return <div className="p-8 text-center text-red-500">Erreur de chargement des annonces communautaires.</div>
    }

    return (
        <div className="container mx-auto px-4 py-12">
            <div className="mb-12">
                <h1 className="font-inter text-4xl font-black tracking-tight text-slate-900 md:text-5xl">
                    Marché <span className="text-primary italic">Communautaire</span>
                </h1>
                <p className="mt-4 text-lg text-slate-500 max-w-2xl">
                    Achetez et vendez du matériel d'occasion entre passionnés. 
                    Toutes les transactions sont sécurisées par Stripe.
                </p>
            </div>

            {listings && listings.length > 0 ? (
                <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {listings.map((listing: any) => (
                        <ListingCard key={listing.id} listing={listing} />
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 py-24 text-center bg-white shadow-sm">
                    <div className="mb-4 rounded-full bg-slate-50 p-4">
                        <User className="h-8 w-8 text-slate-300" />
                    </div>
                    <p className="text-xl font-bold text-slate-400">Aucune annonce active.</p>
                    <p className="mt-2 text-slate-500">Soyez le premier à lister votre matériel !</p>
                </div>
            )}
        </div>
    )
}
