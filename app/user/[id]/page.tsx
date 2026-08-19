import { createClient } from "@/utils/supabase/server"
import { ListingCard } from "@/components/ListingCard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { User, ShoppingBag, Monitor, Calendar, UserX } from "lucide-react"
import { notFound } from "next/navigation"
import Image from "next/image"

export default async function ProfilePage({ params }: { params: { id: string } }) {
    const supabase = createClient()
    const userId = params.id

    // 1. Fetch Profile
    const { data: profile } = await supabase
        .from('profiles')
        .select('id, username, avatar_url, bio, is_rig_public, created_at')
        .eq('id', userId)
        .single()

    if (!profile) {
        return notFound()
    }

    // 2. Fetch Active Listings
    const { data: listings } = await supabase
        .from('listings')
        .select(`
            id, title, price, description, images,
            product:products(image_url, brand, name, category_id, specs),
            seller:profiles(id, username, avatar_url)
        `)
        .eq('user_id', userId)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(24)

    // 3. Fetch Public Rig (User Items)
    const { data: rigItems } = await supabase
        .from('user_items')
        .select(`
            id,
            condition,
            products(id, image_url, category_id, name, brand)
        `)
        .eq('user_id', userId)
        .limit(24)

    return (
        <div className="container mx-auto px-4 py-12">
            {/* Header / Bio */}
            <div className="mb-12 flex flex-col items-center gap-6 md:flex-row md:items-start">
                <div className="relative h-32 w-32 shrink-0 overflow-hidden rounded-full border-4 border-slate-800 bg-slate-900 shadow-xl">
                    {profile.avatar_url ? (
                        <Image src={profile.avatar_url} alt={profile.username} fill sizes="128px" className="object-cover" />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center bg-slate-800">
                            <User className="h-12 w-12 text-slate-500" />
                        </div>
                    )}
                </div>
                <div className="text-center md:text-left">
                    <h1 className="text-4xl font-bold font-sans text-white mb-2">{profile.username || 'Membre Anonyme'}</h1>
                    <div className="flex flex-wrap items-center justify-center gap-4 text-slate-400 md:justify-start">
                        <span className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            Membre depuis 2024
                        </span>
                        <span className="flex items-center gap-1">
                            <ShoppingBag className="h-4 w-4" />
                            {listings?.length || 0} ventes actives
                        </span>
                    </div>
                    {profile.bio && (
                        <p className="mt-4 max-w-lg text-slate-300">{profile.bio}</p>
                    )}
                </div>
            </div>

            {/* Content Tabs */}
            <Tabs defaultValue="sales" className="space-y-8">
                <TabsList className="bg-slate-900/50 border border-slate-800">
                    <TabsTrigger value="sales" className="gap-2">
                        <ShoppingBag className="h-4 w-4" />
                        Ventes ({listings?.length || 0})
                    </TabsTrigger>
                    <TabsTrigger value="rig" className="gap-2">
                        <Monitor className="h-4 w-4" />
                        Public Rig ({rigItems?.length || 0})
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="sales" className="animate-fade-in">
                    {listings && listings.length > 0 ? (
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {listings.map((listing: any) => (
                                <ListingCard key={listing.id} listing={listing} />
                            ))}
                        </div>
                    ) : (
                        <div className="py-12 text-center text-slate-500">
                            Ce membre n'a aucune vente en cours.
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="rig" className="animate-fade-in">
                    {rigItems && rigItems.length > 0 ? (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {rigItems.map((item: any) => (
                                <div key={item.id} className="flex items-center gap-4 rounded-xl border border-white/5 bg-slate-900/50 p-4 transition-colors hover:border-primary/20 hover:bg-slate-900">
                                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded bg-slate-950">
                                        {item.products?.image_url && <Image src={item.products.image_url} alt={item.products.name} fill sizes="64px" className="object-cover" />}
                                    </div>
                                    <div>
                                        <div className="text-xs font-bold text-slate-500 uppercase">{item.products.category_id}</div>
                                        <div className="font-bold text-white line-clamp-1">{item.products.name}</div>
                                        <div className="text-sm text-slate-400">{item.products.brand}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="py-12 text-center text-slate-500">
                            Le Rig de ce membre est privé ou vide.
                        </div>
                    )}
                </TabsContent>
            </Tabs>
        </div>
    )
}
