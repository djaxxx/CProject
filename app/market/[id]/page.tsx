
import { Suspense } from "react"
import { getProductById } from "@/actions/get-products"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ShoppingCart, Activity, ShieldCheck, Zap, Cpu } from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { formatPrice, getKeySpecs } from "@/lib/product-helpers"
import { notFound } from "next/navigation"

export const dynamic = 'force-dynamic'

export default async function ProductPage({
    params,
}: {
    params: { id: string }
}) {
    const product = await getProductById(params.id)

    if (!product) {
        notFound()
    }

    const keySpec = getKeySpecs(product)

    return (
        <div className="min-h-screen bg-background text-slate-950">
            <div className="container mx-auto px-4 py-12">
                {/* Back Button */}
                <div className="mb-8">
                    <Link href="/market">
                        <Button variant="ghost" className="text-slate-500 hover:text-slate-900 transition-colors">
                            <ChevronLeft className="mr-2 h-4 w-4" />
                            Retour au Market
                        </Button>
                    </Link>
                </div>

                <div className="grid gap-12 lg:grid-cols-2 items-start">
                    {/* Image Section */}
                    <div className="relative aspect-square overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-2xl shadow-slate-200/50">
                        {product.image_url ? (
                            <Image
                                src={product.image_url}
                                alt={product.name}
                                fill
                                sizes="(min-width: 1024px) 50vw, 100vw"
                                className="object-cover transition-transform duration-700 hover:scale-110"
                                priority
                                unoptimized
                            />
                        ) : (
                            <div className="flex h-full w-full items-center justify-center bg-slate-50">
                                <Cpu className="h-20 w-20 text-slate-200" />
                            </div>
                        )}
                        <div className="absolute left-6 top-6 rounded-full bg-white/90 px-4 py-1.5 text-[10px] font-black uppercase tracking-widest text-primary backdrop-blur-md border border-slate-100 shadow-sm">
                            {product.brand}
                        </div>
                    </div>

                    {/* Details Section */}
                    <div className="flex flex-col gap-10">
                        <div>
                            <div className="flex items-center gap-3 mb-4">
                                <span className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">{product.category_id}</span>
                                {keySpec && (
                                    <span className="flex items-center gap-1.5 text-xs font-bold text-slate-500 border-l border-slate-200 pl-3">
                                        <Zap className="h-4 w-4 text-amber-500 fill-amber-500" />
                                        {keySpec}
                                    </span>
                                )}
                            </div>
                            <h1 className="text-4xl font-black tracking-tight text-slate-900 font-inter lg:text-6xl leading-tight">
                                {product.name}
                            </h1>
                            <p className="mt-4 text-xl text-slate-500 font-medium italic">
                                {product.model}
                            </p>
                        </div>

                        {/* Price Block */}
                        <div className="rounded-[2.5rem] border border-slate-100 bg-white p-10 shadow-2xl shadow-slate-200/50 relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-2 h-full bg-primary" />
                            
                            <div className="flex items-start justify-between relative">
                                <div>
                                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Estimation du marché</p>
                                    <div className="flex items-baseline gap-3">
                                        <span className="text-5xl font-black text-slate-900 font-mono tracking-tighter">
                                            {formatPrice(product.market_price_min)}
                                        </span>
                                        <span className="text-slate-300 font-light text-3xl">/</span>
                                        <span className="text-3xl font-bold text-slate-400 font-mono tracking-tighter">
                                            {formatPrice(product.market_price_max)}
                                        </span>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="flex items-center gap-1.5 text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-emerald-100">
                                        <Activity className="h-3 w-3" />
                                        <span>Très demandé</span>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
                                <Button size="lg" className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-black h-14 rounded-2xl shadow-lg shadow-slate-900/10" disabled>
                                    <ShoppingCart className="mr-2 h-5 w-5" />
                                    Acheter sur le Market
                                </Button>
                                <Link href="/sell" className="flex-1">
                                    <Button size="lg" variant="outline" className="w-full border-slate-200 bg-white hover:bg-slate-50 h-14 rounded-2xl font-black transition-all">
                                        <ShieldCheck className="mr-2 h-5 w-5 text-emerald-500" />
                                        Vendre le mien
                                    </Button>
                                </Link>
                            </div>
                        </div>

                        {/* Specs Grid */}
                        <div className="rounded-[2.5rem] border border-slate-100 bg-white p-10 shadow-sm">
                            <h3 className="mb-8 font-black text-xl text-slate-900 tracking-tight flex items-center gap-3">
                                <div className="w-8 h-1 bg-primary rounded-full" />
                                Spécifications Techniques
                            </h3>
                            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                                {Object.entries(product.specs || {}).map(([key, value]) => {
                                    if (typeof value === 'object' || key === 'description') return null
                                    return (
                                        <div key={key} className="flex flex-col border-b border-slate-50 pb-3">
                                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{key.replace(/_/g, ' ')}</span>
                                            <span className="font-mono text-slate-700 font-bold">{String(value)}</span>
                                        </div>
                                    )
                                })}
                            </div>
                            {product.specs?.description && (
                                <div className="mt-8 pt-8 border-t border-slate-50">
                                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Description Complète</h4>
                                    <p className="text-slate-600 leading-relaxed font-medium">
                                        {product.specs.description}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
