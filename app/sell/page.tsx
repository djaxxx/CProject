'use client'

import { useRig } from "@/context/rig-context"
import { createListing } from "@/actions/market-actions"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import Image from "next/image"
import { Check, ChevronRight, Euro, Tag, FileText, ArrowLeft, Loader2 } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import Link from "next/link"
import { useRouter } from "next/navigation"

export default function SellPage() {
    const { items, openAuthModal } = useRig()
    const [selectedItemId, setSelectedItemId] = useState<string | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [step, setStep] = useState(1)

    const router = useRouter() // Import needed

    // Using a wrapper to handle the loading state
    async function handleSubmit(formData: FormData) {
        setIsSubmitting(true)
        const result = await createListing(formData)

        if (result?.error) {
            alert(result.error)
            setIsSubmitting(false)
            return
        }

        if (result?.success) {
            router.push('/market/community')
        }
    }

    const selectedItem = items.find(i => i.product.id === selectedItemId)

    // Depreciation Algorithm (Cote)
    const getMultiplier = (condition: string) => {
        switch (condition) {
            case 'new': return 1.0
            case 'used_like_new': return 0.85
            case 'used_good': return 0.65
            case 'broken': return 0.15
            default: return 1.0
        }
    }

    const estimatedValue = selectedItem ? Math.round((selectedItem.product.market_price_min || 0) * getMultiplier(selectedItem.condition)) : 0

    // Auth Check Wrapper (Simple)
    // Ideally we check if user is logged in, but useRig and the context handles the logic.
    // Ifitems is empty and user is not logged in, we might want to prompt.
    // But let's assume if they have items they are logged in (since we cleared local storage for guests).

    return (
        <div className="min-h-screen bg-background px-4 py-12 text-foreground">
            <div className="container max-w-4xl mx-auto">
                <header className="mb-16 text-center">
                    <h1 className="mb-4 font-inter text-5xl font-black tracking-tight text-slate-900">
                        Vendre un <span className="text-primary italic">Composant</span>
                    </h1>
                    <p className="text-lg text-slate-500 max-w-lg mx-auto">
                        Transformez votre setup en cash. Créez une annonce en quelques secondes sur notre marketplace sécurisée.
                    </p>
                </header>

                {/* STEPS PROGRESS */}
                <div className="mb-12 flex items-center justify-center gap-6 text-sm font-bold">
                    <div className={`flex items-center gap-3 px-6 py-2.5 rounded-full transition-all ${step === 1 ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-white border border-slate-200 text-slate-400'}`}>
                        <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] ${step === 1 ? 'bg-white/20' : 'bg-slate-100'}`}>1</span>
                        Sélection
                    </div>
                    <div className="h-[2px] w-12 bg-slate-200" />
                    <div className={`flex items-center gap-3 px-6 py-2.5 rounded-full transition-all ${step === 2 ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-white border border-slate-200 text-slate-400'}`}>
                        <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] ${step === 2 ? 'bg-white/20' : 'bg-slate-100'}`}>2</span>
                        Détails
                    </div>
                </div>

                {step === 1 && (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <h2 className="mb-8 text-2xl font-black text-slate-900 flex items-center gap-3">
                            <div className="p-2 bg-primary/10 rounded-lg">
                                <Tag className="h-5 w-5 text-primary" />
                            </div>
                            Choisissez l'objet à vendre
                        </h2>

                        {items.length > 0 ? (
                            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                                {items.map((item) => (
                                    <div
                                        key={item.product.id}
                                        onClick={() => setSelectedItemId(item.product.id)}
                                        className={`cursor-pointer group relative overflow-hidden rounded-2xl border-2 transition-all duration-300 bg-white ${selectedItemId === item.product.id ? 'border-primary shadow-xl shadow-primary/5' : 'border-slate-100 hover:border-slate-200 hover:shadow-md'}`}
                                    >
                                        <div className="relative aspect-video w-full overflow-hidden bg-slate-50">
                                            {selectedItemId === item.product.id && (
                                                <div className="absolute right-2 top-2 z-10 rounded-full bg-primary p-1.5 text-white shadow-lg animate-in zoom-in duration-300">
                                                    <Check className="h-4 w-4" />
                                                </div>
                                            )}
                                            {item.product.image_url ? (
                                                <Image
                                                    src={item.product.image_url}
                                                    alt={item.product.name}
                                                    fill
                                                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                                                    className="object-cover transition-transform group-hover:scale-110"
                                                />
                                            ) : (
                                                <div className="flex h-full items-center justify-center text-slate-200 italic text-xs">No Visual</div>
                                            )}
                                        </div>
                                        <div className="p-5">
                                            <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">{item.product.category_id}</div>
                                            <h3 className="font-bold text-slate-900 truncate leading-none">{item.product.name}</h3>
                                            <p className="text-sm text-slate-500 mt-1">{item.product.brand}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <Card className="border-dashed border-slate-200 bg-white py-16 text-center rounded-3xl shadow-sm">
                                <CardContent>
                                    <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-slate-50">
                                        <Tag className="h-8 w-8 text-slate-200" />
                                    </div>
                                    <h3 className="text-xl font-bold text-slate-900">Votre inventaire est vide</h3>
                                    <p className="mb-8 text-slate-500 max-w-sm mx-auto">Ajoutez d'abord des composants à votre Rig personnel depuis le catalogue pour pouvoir les revendre.</p>
                                    <Link href="/market">
                                        <Button className="rounded-full px-8 shadow-lg shadow-primary/20">Explorer le Catalogue</Button>
                                    </Link>
                                </CardContent>
                            </Card>
                        )}

                        <div className="mt-12 flex justify-end">
                            <Button
                                size="lg"
                                disabled={!selectedItemId}
                                onClick={() => setStep(2)}
                                className="font-bold rounded-full px-8 shadow-lg shadow-primary/20 transition-transform active:scale-95"
                            >
                                Continuer <ChevronRight className="ml-2 h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                )}

                {step === 2 && selectedItem && (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-2xl mx-auto">
                        <Button variant="ghost" className="mb-8 text-slate-500 hover:text-slate-900" onClick={() => setStep(1)}>
                            <ArrowLeft className="mr-2 h-4 w-4" /> Retour au choix du matériel
                        </Button>

                        <div className="rounded-3xl border border-slate-100 bg-white p-8 shadow-2xl shadow-slate-200/50">
                            <div className="mb-8 flex gap-6 items-center bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-white shadow-sm bg-white">
                                    {selectedItem.product.image_url && (
                                        <Image src={selectedItem.product.image_url} alt={selectedItem.product.name} fill sizes="96px" className="object-cover" />
                                    )}
                                </div>
                                <div>
                                    <h3 className="text-xl font-black text-slate-900 leading-tight">{selectedItem.product.name}</h3>
                                    <p className="text-slate-500 font-medium">{selectedItem.product.brand} • {selectedItem.product.model}</p>
                                    <div className="mt-2 flex items-center gap-2">
                                        <div className="inline-block px-3 py-1 rounded-full bg-emerald-100 text-[11px] font-bold text-emerald-700">
                                            Cote actuelle: {estimatedValue}€
                                        </div>
                                        {estimatedValue !== selectedItem.product.market_price_min && (
                                            <div className="text-xs font-medium text-slate-400 line-through">
                                                Prix neuf: {selectedItem.product.market_price_min}€
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <form action={handleSubmit} className="space-y-8">
                                <input type="hidden" name="productId" value={selectedItem.product.id} />

                                <div className="grid gap-3">
                                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">Prix de vente souhaité</label>
                                    <div className="relative">
                                        <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-2 border-r pr-3 border-slate-100">
                                            <Euro className="h-4 w-4 text-slate-400" />
                                        </div>
                                        <Input
                                            name="price"
                                            type="number"
                                            defaultValue={estimatedValue}
                                            className="pl-16 h-14 bg-slate-50/30 border-slate-100 rounded-xl font-mono text-xl focus:bg-white transition-all shadow-inner"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="grid gap-3">
                                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">État général du produit</label>
                                    <select
                                        name="condition"
                                        defaultValue={selectedItem.condition}
                                        className="flex h-14 w-full rounded-xl border border-slate-100 bg-slate-50/30 px-4 py-2 text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all shadow-inner"
                                        required
                                    >
                                        <option value="new">Neuf (100% de la cote)</option>
                                        <option value="used_like_new">Très bon état (85% de la cote)</option>
                                        <option value="used_good">Usagé (65% de la cote)</option>
                                        <option value="broken">Défectueux (15% de la cote)</option>
                                    </select>
                                </div>

                                <div className="grid gap-3">
                                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">Description détaillée</label>
                                    <textarea
                                        name="description"
                                        rows={5}
                                        className="flex w-full rounded-xl border border-slate-100 bg-slate-50/30 px-4 py-3 text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all shadow-inner"
                                        placeholder="Décrivez l'historique du produit, la présence de la boîte d'origine, etc."
                                        required
                                    />
                                </div>

                                <Button type="submit" size="lg" className="w-full h-14 rounded-xl font-bold bg-primary text-white hover:bg-primary/90 shadow-lg shadow-primary/20 transition-all active:scale-[0.98]" disabled={isSubmitting}>
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Publication en cours...
                                        </>
                                    ) : (
                                        "Mettre en vente maintenant"
                                    )}
                                </Button>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
