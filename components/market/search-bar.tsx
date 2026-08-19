
'use client'

import { Input } from "@/components/ui/input"
import { Search } from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"
import { useDebouncedCallback } from "use-debounce"

export function SearchBar() {
    const searchParams = useSearchParams()
    const { replace } = useRouter()

    const handleSearch = useDebouncedCallback((term: string) => {
        const params = new URLSearchParams(searchParams)
        if (term) {
            params.set('search', term)
        } else {
            params.delete('search')
        }
        params.set('page', '1') // Reset to page 1 on search
        replace(`/market?${params.toString()}`)
    }, 300)

    return (
        <div className="relative w-full">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-300" />
            <Input
                className="h-14 w-full rounded-2xl border-slate-100 bg-white pl-12 pr-4 text-slate-900 placeholder:text-slate-400 focus-visible:ring-primary/20 shadow-sm transition-all focus:shadow-md"
                placeholder="Rechercher un composant (ex: RTX 4080)..."
                onChange={(e) => handleSearch(e.target.value)}
                defaultValue={searchParams.get('search')?.toString()}
            />
        </div>
    )
}
