'use client'

import { useRig } from "@/context/rig-context"
import { RigVisualizer } from "@/components/dashboard/rig-visualizer"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Cpu, DollarSign, Monitor } from "lucide-react"

export function DashboardContent() {
    const { items, totalOriginalValue, totalDepreciatedValue } = useRig()

    return (
        <div className="container mx-auto px-4 py-12">
            <div className="mb-10 text-center md:text-left">
                <h1 className="font-sans text-4xl font-black tracking-tight text-slate-900 mb-2">
                    MON <span className="text-indigo-600">RIG</span>
                </h1>
                <p className="text-slate-500 text-lg">Gérez votre configuration et vérifiez la compatibilité.</p>
            </div>

            <div className="space-y-8">
                {/* Stats Cards */}
                <div className="grid gap-6 md:grid-cols-3">
                    <Card className="border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Valeur Totale</CardTitle>
                            <div className="h-10 w-10 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-600">
                                <DollarSign className="h-5 w-5" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-baseline gap-3">
                                <div className="text-3xl font-black text-slate-900">
                                    {totalDepreciatedValue.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}
                                </div>
                                {totalDepreciatedValue !== totalOriginalValue && (
                                    <div className="text-lg font-medium text-slate-400 line-through">
                                        {totalOriginalValue.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}
                                    </div>
                                )}
                            </div>
                            <p className="text-sm text-slate-400 font-medium mt-1">Cote actuelle (selon l'usure)</p>
                        </CardContent>
                    </Card>
                    <Card className="border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Composants</CardTitle>
                            <div className="h-10 w-10 bg-violet-50 rounded-full flex items-center justify-center text-violet-600">
                                <Cpu className="h-5 w-5" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-black text-slate-900">{items.length}</div>
                            <p className="text-sm text-slate-400 font-medium mt-1">Pièces dans la configuration</p>
                        </CardContent>
                    </Card>
                    <Card className="border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Statut</CardTitle>
                            <div className="h-10 w-10 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600">
                                <Monitor className="h-5 w-5" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-black text-slate-900">
                                {items.length > 0 ? "En cours" : "Vide"}
                            </div>
                            <p className="text-sm text-slate-400 font-medium mt-1">
                                {items.length > 0 ? "Prêt à commander / vendre" : "Commencez l'assemblage"}
                            </p>
                            {items.length > 0 && (
                                <div className="mt-4">
                                    <a href="/sell" className="inline-flex items-center justify-center rounded-full bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 transition-colors">
                                        Revendre mon Rig
                                    </a>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Visual Rig Builder */}
                <RigVisualizer />
            </div>
        </div>
    )
}
