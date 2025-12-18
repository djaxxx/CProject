
import { Suspense } from "react"
import { getProducts, getCategories } from "@/actions/get-products"
import { ProductCard } from "@/components/ProductCard"
import { FiltersSidebar } from "@/components/market/filters-sidebar"
import { SearchBar } from "@/components/market/search-bar"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"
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
        <div className="min-h-screen bg-slate-950 text-slate-200">
            <div className="container mx-auto px-4 py-8">
                <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-white font-orbitron">
                            Marketplace
                        </h1>
                        <p className="text-slate-400">
                            Explorez les meilleurs composants pour votre Rig.
                        </p>
                    </div>
                    <SearchBar />
                </div>

                <div className="flex flex-col gap-8 md:flex-row">
                    {/* Sidebar */}
                    <aside className="w-full md:w-64 shrink-0">
                        <FiltersSidebar categories={categories} />
                    </aside>

                    {/* Main Grid */}
                    <main className="flex-1">
                        {products.length > 0 ? (
                            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3">
                                {products.map((product) => (
                                    <ProductCard key={product.id} product={product} />
                                ))}
                            </div>
                        ) : (
                            <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-slate-800 bg-slate-900/20">
                                <p className="text-slate-500">Aucun produit trouvé.</p>
                            </div>
                        )}

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="mt-8 flex justify-center gap-2">
                                <Link href={`/market?page=${Math.max(1, page - 1)}${category ? `&category=${category}` : ''}${search ? `&search=${search}` : ''}`}>
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        disabled={page <= 1}
                                        className="border-slate-800 bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-white"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </Button>
                                </Link>
                                <div className="flex items-center px-4 text-sm font-medium text-slate-400">
                                    Page {page} sur {totalPages}
                                </div>
                                <Link href={`/market?page=${Math.min(totalPages, page + 1)}${category ? `&category=${category}` : ''}${search ? `&search=${search}` : ''}`}>
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        disabled={page >= totalPages}
                                        className="border-slate-800 bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-white"
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </Button>
                                </Link>
                            </div>
                        )}
                    </main>
                </div>
            </div>
        </div>
    )
}
