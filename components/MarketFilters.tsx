"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { Slider } from "@/components/ui/slider"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { useState, useEffect } from "react"

export function MarketFilters() {
    const router = useRouter()
    const searchParams = useSearchParams()

    const [priceRange, setPriceRange] = useState([0, 5000])
    const [selectedBrands, setSelectedBrands] = useState<string[]>([])

    // Initialize state from URL params
    useEffect(() => {
        const minPrice = searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) : 0
        const maxPrice = searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : 5000
        setPriceRange([minPrice, maxPrice])

        const brands = searchParams.get("brands")?.split(",") || []
        setSelectedBrands(brands)
    }, [searchParams])

    const handlePriceChange = (value: number[]) => {
        setPriceRange(value)
    }

    const handleBrandChange = (brand: string, checked: boolean) => {
        if (checked) {
            setSelectedBrands([...selectedBrands, brand])
        } else {
            setSelectedBrands(selectedBrands.filter((b) => b !== brand))
        }
    }

    const applyFilters = () => {
        const params = new URLSearchParams()
        params.set("minPrice", priceRange[0].toString())
        params.set("maxPrice", priceRange[1].toString())
        if (selectedBrands.length > 0) {
            params.set("brands", selectedBrands.join(","))
        }
        router.push(`/market?${params.toString()}`)
    }

    const brands = ["NVIDIA", "AMD", "Intel", "ASUS", "MSI", "Gigabyte", "Corsair"]

    return (
        <div className="space-y-6 rounded-xl border border-white/10 bg-slate-900/50 p-6 backdrop-blur-sm">
            <div>
                <h3 className="mb-4 font-orbitron text-lg font-bold text-white">Price Range</h3>
                <Slider
                    defaultValue={[0, 5000]}
                    value={priceRange}
                    max={5000}
                    step={100}
                    onValueChange={handlePriceChange}
                    className="mb-2"
                />
                <div className="flex justify-between text-sm text-muted-foreground">
                    <span>{priceRange[0]}€</span>
                    <span>{priceRange[1]}€</span>
                </div>
            </div>

            <div>
                <h3 className="mb-4 font-orbitron text-lg font-bold text-white">Brands</h3>
                <div className="space-y-2">
                    {brands.map((brand) => (
                        <div key={brand} className="flex items-center space-x-2">
                            <Checkbox
                                id={`brand-${brand}`}
                                checked={selectedBrands.includes(brand)}
                                onCheckedChange={(checked) => handleBrandChange(brand, checked as boolean)}
                            />
                            <Label htmlFor={`brand-${brand}`} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                {brand}
                            </Label>
                        </div>
                    ))}
                </div>
            </div>

            <Button onClick={applyFilters} className="w-full bg-primary text-slate-950 hover:bg-primary/90">
                Apply Filters
            </Button>
        </div>
    )
}
