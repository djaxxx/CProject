"use client"

import Link from "next/link"
import { cn } from "@/lib/utils"
import { Cpu, HardDrive, Monitor, Mouse, Box, Fan, Zap, Layers } from "lucide-react"
import { useSearchParams } from "next/navigation"

const ICON_MAP: Record<string, any> = {
    'cpu': Cpu,
    'gpu': Monitor,
    'ram': HardDrive,
    'storage': HardDrive,
    'motherboard': Layers,
    'case': Box,
    'cooling': Fan,
    'psu': Zap,
    'peripheral': Mouse,
    'monitor': Monitor
}

interface Category {
    id: string
    name: string
}

interface CategoryHUDProps {
    categories: Category[]
}

export function CategoryHUD({ categories }: CategoryHUDProps) {
    const searchParams = useSearchParams()
    const currentCategory = searchParams.get('category')

    return (
        <div className="sticky top-16 z-40 -mx-4 overflow-hidden border-b border-slate-200 bg-white/80 backdrop-blur-md px-4 py-4 md:static md:mx-0 md:border-none md:bg-transparent md:p-0">
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide md:flex-wrap md:justify-center">
                <Link
                    href="/market"
                    className={cn(
                        "flex shrink-0 items-center gap-2 rounded-full border px-5 py-2 text-[10px] font-black uppercase tracking-widest transition-all duration-300",
                        !currentCategory
                            ? "border-primary bg-primary text-white shadow-lg shadow-primary/20"
                            : "border-slate-100 bg-white text-slate-400 hover:border-slate-300 hover:text-slate-600 shadow-sm"
                    )}
                >
                    <Layers className="h-4 w-4" />
                    Tout
                </Link>
                {categories.map((cat) => {
                    const iconKey = cat.id?.toLowerCase() || 'default'
                    const Icon = ICON_MAP[iconKey] || Layers
                    const isActive = currentCategory === cat.id
                    return (
                        <Link
                            key={cat.id}
                            href={`/market?category=${cat.id}`}
                            className={cn(
                                "flex shrink-0 items-center gap-2 rounded-full border px-5 py-2 text-[10px] font-black uppercase tracking-widest transition-all duration-300",
                                isActive
                                    ? "border-primary bg-primary text-white shadow-lg shadow-primary/20"
                                    : "border-slate-100 bg-white text-slate-400 hover:border-slate-300 hover:text-slate-600 shadow-sm"
                            )}
                        >
                            <Icon className="h-4 w-4" />
                            {cat.name}
                        </Link>
                    )
                })}
            </div>
        </div>
    )
}
