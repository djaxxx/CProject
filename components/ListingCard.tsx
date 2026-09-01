'use client'

import Image from "next/image"
import Link from "next/link"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ShoppingCart, User, CheckCircle, AlertTriangle, Loader2 } from "lucide-react"
import { formatPrice } from "@/lib/product-helpers"
import { useState } from "react"
import { useRig } from "@/context/rig-context"
import { checkCompatibility } from "@/utils/compatibility"

interface ListingProps {
    listing: {
        id: string
        title: string
        price: number
        description: string | null
        images: string[] | null
        product: {
            image_url: string | null
            brand: string
            name: string
            category_id?: string
            specs?: any
        }
        seller: {
            id: string
            username: string
            avatar_url: string | null
        }
    }
}

const DEFAULT_CATEGORY_IMAGES: Record<string, string> = {
    gpu: 'https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&q=80&w=800',
    cpu: 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&q=80&w=800',
    motherboard: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=800',
    ram: 'https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&q=80&w=800',
    storage: 'https://images.unsplash.com/photo-1597852074816-d933c7d2b988?auto=format&fit=crop&q=80&w=800',
    psu: 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&q=80&w=800',
    case: 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&q=80&w=800',
    cooling: 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&q=80&w=800',
    monitor: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&q=80&w=800',
}

export function ListingCard({ listing }: ListingProps) {
    const { items } = useRig()
    const [isLoading, setIsLoading] = useState(false)
    const categoryKey = listing.product?.category_id || 'gpu'
    const fallbackImage = DEFAULT_CATEGORY_IMAGES[categoryKey] || DEFAULT_CATEGORY_IMAGES.gpu
    const [imageSrc, setImageSrc] = useState<string>(listing.images?.[0] || listing.product?.image_url || fallbackImage)

    const { compatible } = checkCompatibility(listing.product, items)
    const showCompat = items.length > 0 && ['cpu', 'motherboard', 'ram'].includes(listing.product.category_id || '')

    const handleBuyNow = async () => {
        try {
            setIsLoading(true)
            const response = await fetch('/api/checkout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ listingId: listing.id }),
            })

            if (!response.ok) {
                throw new Error('Network response was not ok')
            }

            const data = await response.json()
            if (data.url) {
                window.location.href = data.url
            }
        } catch (error) {
            console.error('Error during checkout:', error)
            alert("Erreur lors de l'initialisation du paiement.")
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="animate-in fade-in zoom-in-95 duration-300">
            <Card className={`group overflow-hidden border-slate-200 bg-white transition-all duration-300 hover:border-primary/30 hover:shadow-lg ${!compatible && showCompat ? 'opacity-80' : ''}`}>
                <CardHeader className="p-0">
                    <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
                        {imageSrc ? (
                            <Image
                                src={imageSrc}
                                alt={listing.title}
                                fill
                                sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                                className="object-cover transition-transform duration-700 group-hover:scale-105"
                                onError={() => setImageSrc(fallbackImage)}
                                unoptimized
                            />
                        ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-300">
                                <span className="text-xs font-medium uppercase tracking-widest">No visual</span>
                            </div>
                        )}
                        <div className="absolute right-2 top-2 flex flex-col items-end gap-2">
                            <Badge className="bg-white/90 text-slate-900 border-slate-200 hover:bg-white transition-colors backdrop-blur-sm">
                                {listing.product.brand}
                            </Badge>
                            {showCompat && (
                                <Badge className={`${compatible ? 'bg-emerald-500 text-white border-none' : 'bg-rose-500 text-white border-none'} shadow-sm`}>
                                    {compatible ? (
                                        <span className="flex items-center gap-1"><CheckCircle className="h-3 w-3" /> Compatible</span>
                                    ) : (
                                        <span className="flex items-center gap-1"><AlertTriangle className="h-3 w-3" /> Incompatible</span>
                                    )}
                                </Badge>
                            )}
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-2 mb-1">
                        <h3 className="line-clamp-1 text-base font-bold text-slate-900 group-hover:text-primary transition-colors">{listing.title}</h3>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400 mb-3">
                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100">
                            <User className="h-3 w-3 text-slate-500" />
                        </div>
                        <Link href={`/user/${listing.seller.id}`} className="hover:text-primary hover:underline transition-colors font-medium">
                            {listing.seller.username || 'Unknown Seller'}
                        </Link>
                    </div>
                    <p className="line-clamp-2 text-xs text-slate-500 leading-relaxed">
                        {listing.description || `Selling my ${listing.product.name}...`}
                    </p>
                </CardContent>
                <CardFooter className="flex items-center justify-between p-4 pt-0">
                    <span className="font-mono text-xl font-black text-slate-900">
                        {formatPrice(listing.price)}
                    </span>
                    <Button 
                        size="sm" 
                        variant={compatible || !showCompat ? "default" : "secondary"} 
                        className="gap-2 rounded-full px-4 shadow-sm transition-transform active:scale-95" 
                        onClick={handleBuyNow} 
                        disabled={isLoading}
                    >
                        {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingCart className="h-4 w-4" />}
                        {isLoading ? "Chargement..." : "Buy Now"}
                    </Button>
                </CardFooter>
            </Card>
        </div>
    )
}
