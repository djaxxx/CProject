'use client'

import Image from "next/image"
import Link from "next/link"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus, Cpu, Zap, Check } from "lucide-react"
import { Product } from "@/actions/get-products"
import { useRig } from "@/context/rig-context"

import { getKeySpecs, formatPrice } from "@/lib/product-helpers"

interface ProductCardProps {
    product: Product
}

export function ProductCard({ product }: ProductCardProps) {
    const { addToRig, isInRig } = useRig()
    const isAdded = isInRig(product.id)

    const keySpec = getKeySpecs(product)

    return (
        <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
            <Card className="group relative overflow-hidden border-slate-200 bg-white transition-all duration-300 hover:border-primary/50 hover:shadow-xl hover:shadow-primary/5">
                <Link href={`/market/${product.id}`} className="relative z-10">
                    <CardHeader className="p-0">
                        <div className="relative aspect-square w-full overflow-hidden bg-slate-50">
                            {product.image_url ? (
                                <Image
                                    src={product.image_url}
                                    alt={product.name}
                                    fill
                                    sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                                    className="object-cover transition-transform duration-700 group-hover:scale-110"
                                />
                            ) : (
                                <div className="flex h-full w-full flex-col items-center justify-center text-slate-300">
                                    <Cpu className="h-12 w-12 opacity-50" />
                                </div>
                            )}
                            <div className="absolute left-2 top-2 rounded-md bg-white/90 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-primary backdrop-blur-sm border border-slate-200 shadow-sm">
                                {product.brand}
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-4 pb-2">
                        <div className="mb-1 flex items-center justify-between">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{product.category_id}</span>
                            {keySpec && (
                                <span className="flex items-center gap-1 text-[10px] font-medium text-slate-500">
                                    <Zap className="h-3 w-3 text-amber-500 fill-amber-500" />
                                    {keySpec}
                                </span>
                            )}
                        </div>
                        <h3 className="line-clamp-2 text-sm font-bold text-slate-800 group-hover:text-primary transition-colors leading-tight">
                            {product.name}
                        </h3>
                    </CardContent>
                </Link>
                <CardFooter className="relative z-10 flex items-center justify-between p-4 pt-2">
                    <div className="flex flex-col">
                        <span className="text-[10px] font-medium text-slate-400 uppercase">Est. Market</span>
                        <div className="font-mono text-lg font-black text-slate-900">
                            {formatPrice(product.market_price_min)}
                        </div>
                    </div>
                    <Button
                        size="icon"
                        variant={isAdded ? "secondary" : "outline"}
                        className={`h-9 w-9 rounded-full transition-all duration-300 ${isAdded
                            ? "bg-green-100 text-green-600 border-green-200 hover:bg-green-200"
                            : "border-slate-200 bg-slate-50 text-slate-600 hover:border-primary hover:bg-primary hover:text-white"
                            }`}
                        onClick={(e) => {
                            e.preventDefault()
                            e.stopPropagation()
                            !isAdded && addToRig(product)
                        }}
                        disabled={isAdded}
                    >
                        {isAdded ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    </Button>
                </CardFooter>
            </Card>
        </div>
    )
}
