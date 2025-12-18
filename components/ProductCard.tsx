'use client'

import Image from "next/image"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus, Cpu, Zap, Check } from "lucide-react"
import { Product } from "@/actions/get-products"
import { useRig } from "@/context/rig-context"

interface ProductCardProps {
    product: Product
}

export function ProductCard({ product }: ProductCardProps) {
    const { addToRig, isInRig } = useRig()
    const isAdded = isInRig(product.id)

    // Helper to extract key specs based on category (simplified for now)
    const getKeySpecs = () => {
        const specs = product.specs || {}
        if (product.category_id === 'gpu') return `${specs.memory || '?'}GB ${specs.memory_type || ''}`
        if (product.category_id === 'cpu') return `${specs.cores?.total || '?'} Cores / ${specs.clocks?.performance?.boost || '?'} GHz`
        if (product.category_id === 'ram') return `${specs.capacity || '?'} ${specs.type || ''}`
        return null
    }

    const keySpec = getKeySpecs()

    return (
        <Card className="group relative overflow-hidden border-slate-800 bg-slate-950/80 backdrop-blur-sm transition-all duration-300 hover:border-violet-500/50 hover:shadow-[0_0_30px_rgba(139,92,246,0.15)]">
            <CardHeader className="p-0">
                <div className="relative aspect-square w-full overflow-hidden bg-slate-900/50">
                    {product.image_url ? (
                        <Image
                            src={product.image_url}
                            alt={product.name}
                            fill
                            className="object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                    ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center text-slate-700">
                            <Cpu className="h-12 w-12 opacity-20" />
                            <span className="mt-2 text-xs font-mono uppercase">No Image</span>
                        </div>
                    )}
                    <div className="absolute left-2 top-2 rounded-sm bg-violet-500/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-violet-400 backdrop-blur-md border border-violet-500/20">
                        {product.brand}
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-4">
                <div className="mb-1 flex items-center justify-between">
                    <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{product.category_id}</span>
                    {keySpec && (
                        <span className="flex items-center gap-1 text-[10px] font-medium text-slate-400">
                            <Zap className="h-3 w-3 text-yellow-500" />
                            {keySpec}
                        </span>
                    )}
                </div>
                <h3 className="line-clamp-2 text-sm font-bold text-slate-100 group-hover:text-violet-400 transition-colors">
                    {product.name}
                </h3>
            </CardContent>
            <CardFooter className="flex items-center justify-between p-4 pt-0">
                <div className="flex flex-col">
                    <span className="text-[10px] text-slate-500">Est. Price</span>
                    <div className="font-mono text-lg font-bold text-cyan-400 text-shadow-sm">
                        {product.market_price_min}€
                    </div>
                </div>
                <Button
                    size="icon"
                    variant={isAdded ? "secondary" : "outline"}
                    className={`h-9 w-9 transition-all duration-300 ${isAdded
                        ? "bg-green-500/20 text-green-500 border-green-500/50 hover:bg-green-500/30"
                        : "border-slate-700 bg-slate-900/50 text-slate-400 hover:border-violet-500 hover:bg-violet-500 hover:text-white"
                        }`}
                    onClick={() => !isAdded && addToRig(product)}
                    disabled={isAdded}
                >
                    {isAdded ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                </Button>
            </CardFooter>
        </Card>
    )
}
