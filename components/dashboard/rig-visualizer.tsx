"use client"

import { useRig } from "@/context/rig-context"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import Image from "next/image"
import { Plus, X, Cpu, Monitor, HardDrive, Zap, Box, Fan, Mouse } from "lucide-react"
import { cn } from "@/lib/utils"

const SLOTS = [
    { id: 'cpu', label: 'Processeur', icon: Cpu, text: "La puissance de calcul" },
    { id: 'motherboard', label: 'Carte Mère', icon: Box, text: "Le cœur du système" },
    { id: 'gpu', label: 'Carte Graphique', icon: Monitor, text: "Pixels et performances" },
    { id: 'ram', label: 'Mémoire RAM', icon: HardDrive, text: "Pour le multitâche" },
    { id: 'storage', label: 'Stockage', icon: HardDrive, text: "Disque principal" },
    { id: 'cooling', label: 'Refroidissement', icon: Fan, text: "Ventirad ou Watercooling" },
    { id: 'psu', label: 'Alimentation', icon: Zap, text: "L'énergie du système" },
    { id: 'case', label: 'Boîtier', icon: Box, text: "Le châssis du PC" },
]

const PERIPHERALS = [
    { id: 'monitor', label: 'Écran', icon: Monitor },
    { id: 'peripheral', label: 'Périphériques', icon: Mouse },
]

export function RigVisualizer() {
    const { items, removeFromRig, updateCondition } = useRig()

    const getItems = (slotId: string) => items.filter(i => i.product.category_id === slotId)

    return (
        <div className="space-y-12">
            {/* Main PC Components Grid */}
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6 md:p-10 shadow-sm">
                <div className="mb-8 flex items-center justify-between">
                    <div>
                        <h3 className="font-sans text-2xl font-black text-slate-900 flex items-center gap-3">
                            <Box className="h-7 w-7 text-indigo-600" />
                            Composants du PC
                        </h3>
                        <p className="text-slate-500 mt-1">Sélectionnez les pièces pour assembler votre unité centrale.</p>
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {SLOTS.map((slot) => {
                        const slotItems = getItems(slot.id)
                        const isFilled = slotItems.length > 0

                        return (
                            <div key={slot.id} className={cn(
                                "group flex flex-col rounded-2xl border-2 transition-all duration-300 bg-white",
                                isFilled
                                    ? "border-slate-200 shadow-md hover:border-indigo-300 hover:shadow-lg"
                                    : "border-dashed border-slate-300 hover:border-indigo-400 hover:bg-indigo-50/30"
                            )}>
                                {/* Slot Content */}
                                <div className="flex flex-col h-full p-5">
                                    <div className="flex items-center gap-3 mb-4">
                                        <div className={cn(
                                            "p-2 rounded-lg",
                                            isFilled ? "bg-indigo-50 text-indigo-600" : "bg-slate-100 text-slate-500 group-hover:bg-indigo-100 group-hover:text-indigo-600 transition-colors"
                                        )}>
                                            <slot.icon className="h-5 w-5" />
                                        </div>
                                        <h4 className="font-bold text-slate-900">{slot.label}</h4>
                                    </div>

                                    <div className="flex-1 flex flex-col">
                                        {isFilled ? (
                                            <div className="space-y-3">
                                                {slotItems.map((item) => (
                                                    <div key={item.product.id} className="relative flex flex-col gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 transition-colors hover:border-slate-200">
                                                        <div className="flex items-center gap-3">
                                                            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded bg-white border border-slate-100">
                                                                {item.product.image_url && (
                                                                    <Image
                                                                        src={item.product.image_url}
                                                                        alt={item.product.name}
                                                                        fill
                                                                        sizes="48px"
                                                                        className="object-contain p-1"
                                                                    />
                                                                )}
                                                            </div>
                                                            <div className="min-w-0 flex-1">
                                                                <p className="truncate text-sm font-bold text-slate-900">{item.product.name}</p>
                                                                <p className="text-xs font-semibold text-slate-500">{item.product.brand}</p>
                                                            </div>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-8 w-8 text-slate-400 hover:bg-red-50 hover:text-red-500 absolute -top-2 -right-2 bg-white border border-slate-200 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                                                                onClick={() => removeFromRig(item.product.id)}
                                                            >
                                                                <X className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                        <div className="mt-1 flex items-center justify-between border-t border-slate-200 pt-2">
                                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">État du composant :</span>
                                                            <select
                                                                className="h-7 w-28 rounded-md border border-slate-200 bg-white px-1 text-xs font-bold text-slate-600 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                                                                value={item.condition}
                                                                onChange={(e) => updateCondition(item.id, e.target.value)}
                                                            >
                                                                <option value="new">Neuf (100%)</option>
                                                                <option value="used_like_new">TBE (85%)</option>
                                                                <option value="used_good">Usagé (65%)</option>
                                                                <option value="broken">Cassé (15%)</option>
                                                            </select>
                                                        </div>
                                                    </div>
                                                ))}
                                                {['ram', 'storage', 'gpu'].includes(slot.id) && (
                                                    <Link href={`/market?category=${slot.id}`} className="block mt-2">
                                                        <div className="flex items-center justify-center rounded-xl border border-dashed border-slate-300 py-2.5 text-sm font-semibold text-slate-500 transition-colors hover:border-indigo-400 hover:text-indigo-600 hover:bg-indigo-50/50">
                                                            <Plus className="mr-2 h-4 w-4" /> Ajouter un autre
                                                        </div>
                                                    </Link>
                                                )}
                                            </div>
                                        ) : (
                                            <Link href={`/market?category=${slot.id}`} className="flex flex-1 flex-col items-center justify-center text-center">
                                                <p className="text-sm font-medium text-slate-400 mb-4">{slot.text}</p>
                                                <div className="flex items-center justify-center rounded-full bg-slate-900 px-6 py-2.5 text-sm font-bold text-white transition-transform group-hover:scale-105 shadow-md">
                                                    <Plus className="mr-2 h-4 w-4" /> Choisir
                                                </div>
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>

            {/* Peripherals Section */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-10 shadow-sm">
                <div className="mb-8 flex items-center justify-between">
                    <div>
                        <h3 className="font-sans text-2xl font-black text-slate-900 flex items-center gap-3">
                            <Mouse className="h-7 w-7 text-violet-500" />
                            Périphériques & Écrans
                        </h3>
                        <p className="text-slate-500 mt-1">Complétez votre setup avec un écran, clavier, souris.</p>
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    {PERIPHERALS.map((slot) => {
                        const slotItems = getItems(slot.id)
                        const isFilled = slotItems.length > 0
                        return (
                            <div key={slot.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                                <div className="mb-5 flex items-center justify-between border-b border-slate-200 pb-4">
                                    <h4 className="font-bold text-slate-900 flex items-center gap-2">
                                        <slot.icon className="h-5 w-5 text-slate-400" />
                                        {slot.label}
                                    </h4>
                                    <Link href={`/market?category=${slot.id}`}>
                                        <Button size="sm" variant="outline" className="h-8 border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold">
                                            <Plus className="h-4 w-4 mr-1" /> Ajouter
                                        </Button>
                                    </Link>
                                </div>
                                <div className="space-y-3">
                                    {isFilled ? slotItems.map(item => (
                                        <div key={item.product.id} className="group relative flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                                            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded bg-slate-50 border border-slate-100">
                                                {item.product.image_url && <Image src={item.product.image_url} alt={item.product.name} fill sizes="48px" className="object-contain p-1" />}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-bold text-slate-900">{item.product.name}</p>
                                                <p className="text-xs font-semibold text-slate-500">{item.product.brand}</p>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8 text-slate-400 hover:bg-red-50 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                                onClick={() => removeFromRig(item.product.id)}
                                            >
                                                <X className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    )) : (
                                        <div className="flex h-16 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white">
                                            <p className="text-sm font-medium text-slate-400">Aucun composant sélectionné.</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}
