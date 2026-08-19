
import { Suspense } from "react"
import { getProducts, getCategories } from "@/actions/get-products"
import { ProductCard } from "@/components/ProductCard"
import { SearchBar } from "@/components/market/search-bar"
import { CategoryHUD } from "@/components/market/category-hud"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight, Zap, Cpu } from "lucide-react"
import Link from "next/link"

export const dynamic = 'force-dynamic'

export default async function MarketPage({
    searchParams,
}: {
    searchParams: { [key: string]: string | string[] | undefined }
}) {
    const page = Number(searchParams.page) || 1
    const category = typeof searchParams.category === 'string' ? searchParams.category : undefined
    const search = typeof searchParams.search === 'string' ? searchParams.search : undefined

    const [productsData, categories] = await Promise.all([
        getProducts({ page, limit: 24, category, search }),
        getCategories()
    ])

    const { products, totalPages } = productsData

    return (
        <div className="min-h-screen bg-background text-foreground selection:bg-primary/20 selection:text-primary">

            {/* Hero Section */}
            <div className="relative overflow-hidden border-b border-slate-200 bg-white py-16 text-center">
                {/* Modern Decorative background */}
                <div className="absolute inset-0 -z-10 bg-[radial-gradient(45%_45%_at_50%_50%,rgba(99,102,241,0.05)_0,rgba(255,255,255,0)_100%)]" />
                <div className="absolute top-0 left-0 right-0 h-[500px] -z-20 opacity-[0.03] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]" />
                
                <div className="container relative z-10 mx-auto px-4">
                    <div className="mx-auto max-w-3xl">
                        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-primary shadow-sm">
                            <Zap className="h-3 w-3 fill-primary" />
                            Elite Hardware Selection
                        </div>
                        <h1 className="mb-6 font-inter text-5xl font-black tracking-tight text-slate-900 md:text-7xl">
                            Catalogue <span className="text-primary italic">Builder</span>
                        </h1>
                        <p className="mb-10 text-lg text-slate-500 max-w-xl mx-auto leading-relaxed">
                            Configurez votre setup avec les meilleurs composants du marché. 
                            Une sélection premium pour des performances sans compromis.
                        </p>
                        <div className="mx-auto max-w-md shadow-2xl shadow-primary/5">
                            <SearchBar />
                        </div>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-4 py-12">

                {/* Categories HUD */}
                <div className="mb-16">
                    <CategoryHUD categories={categories} />
                </div>

                {/* Main Grid */}
                <main>
                    {products.length > 0 ? (
                        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {products.map((product) => (
                                <ProductCard key={product.id} product={product} />
                            ))}
                        </div>
                    ) : (
                        <div className="flex h-80 flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white shadow-sm">
                            <div className="mb-4 rounded-full bg-slate-50 p-4">
                                <Cpu className="h-8 w-8 text-slate-300" />
                            </div>
                            <p className="text-lg font-medium text-slate-400">Aucun composant détecté.</p>
                            <Button variant="link" className="mt-2 text-primary font-bold" asChild>
                                <Link href="/market">Voir tout le catalogue</Link>
                            </Button>
                        </div>
                    )}

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="mt-20 flex justify-center items-center gap-3">
                            <Link href={`/market?page=${Math.max(1, page - 1)}${category ? `&category=${category}` : ''}${search ? `&search=${search}` : ''}`}>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    disabled={page <= 1}
                                    className="h-12 w-12 rounded-full border-slate-200 bg-white text-slate-600 hover:border-primary hover:text-primary transition-all shadow-sm"
                                >
                                    <ChevronLeft className="h-5 w-5" />
                                </Button>
                            </Link>
                            
                            <div className="flex h-12 items-center justify-center rounded-full border border-slate-200 bg-white px-8 text-sm font-bold text-slate-500 shadow-sm">
                                Page <span className="mx-2 text-slate-900 font-black">{page}</span> / <span className="ml-2">{totalPages}</span>
                            </div>

                            <Link href={`/market?page=${Math.min(totalPages, page + 1)}${category ? `&category=${category}` : ''}${search ? `&search=${search}` : ''}`}>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    disabled={page >= totalPages}
                                    className="h-12 w-12 rounded-full border-slate-200 bg-white text-slate-600 hover:border-primary hover:text-primary transition-all shadow-sm"
                                >
                                    <ChevronRight className="h-5 w-5" />
                                </Button>
                            </Link>
                        </div>
                    )}
                </main>
            </div>
        </div>
    )
}

