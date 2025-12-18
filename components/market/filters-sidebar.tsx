
'use client'

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"

interface Category {
    id: string
    name: string
}

interface FiltersSidebarProps {
    categories: Category[]
}

export function FiltersSidebar({ categories }: FiltersSidebarProps) {
    const searchParams = useSearchParams()
    const currentCategory = searchParams.get('category')

    return (
        <div className="w-full space-y-4">
            <div className="font-bold text-slate-200 text-lg tracking-tight">
                Catégories
            </div>
            <ScrollArea className="h-[calc(100vh-200px)] pr-4">
                <div className="flex flex-col space-y-1">
                    <Link href="/market">
                        <Button
                            variant="ghost"
                            className={cn(
                                "w-full justify-start text-sm font-medium",
                                !currentCategory
                                    ? "bg-violet-500/10 text-violet-400 hover:bg-violet-500/20 hover:text-violet-300"
                                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                            )}
                        >
                            Tout voir
                        </Button>
                    </Link>
                    {categories.map((category) => (
                        <Link key={category.id} href={`/market?category=${category.id}`}>
                            <Button
                                variant="ghost"
                                className={cn(
                                    "w-full justify-start text-sm font-medium",
                                    currentCategory === category.id
                                        ? "bg-violet-500/10 text-violet-400 hover:bg-violet-500/20 hover:text-violet-300"
                                        : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                                )}
                            >
                                {category.name}
                            </Button>
                        </Link>
                    ))}
                </div>
            </ScrollArea>
        </div>
    )
}
