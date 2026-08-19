"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
    Activity,
    AlertTriangle,
    CheckCircle2,
    Clock,
    Database,
    RefreshCw,
    Server,
    Zap,
} from "lucide-react"

type PerformanceSample = {
    index: number
    duration_ms: number
    ok: boolean
}

type PerformanceReport = {
    status: "success" | "error"
    timestamp: string
    message?: string
    metrics?: {
        source: string
        query: string
        sample_count: number
        api_duration_ms: number
        database_average_ms: number
        database_p50_ms: number
        database_p90_ms: number
        target_threshold_ms: number
        scalability_status: "Optimal" | "Warning"
    }
    samples: PerformanceSample[]
}

const formatMs = (value?: number) => {
    if (typeof value !== "number" || Number.isNaN(value)) return "--"
    return `${value.toFixed(value < 10 ? 2 : 1)} ms`
}

export default function MonitoringPage() {
    const [report, setReport] = useState<PerformanceReport | null>(null)
    const [history, setHistory] = useState<PerformanceSample[]>([])
    const [isRefreshing, setIsRefreshing] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const refreshMetrics = useCallback(async () => {
        setIsRefreshing(true)
        setError(null)

        try {
            const controller = new AbortController()
            const timeout = window.setTimeout(() => controller.abort(), 5000)
            const response = await fetch("/api/health/performance", {
                cache: "no-store",
                signal: controller.signal,
            })
            window.clearTimeout(timeout)
            const data = (await response.json()) as PerformanceReport

            if (!response.ok || data.status === "error") {
                throw new Error(data.message || "La mesure de performance a échoué.")
            }

            setReport(data)
            setHistory((current) => [...current, ...data.samples].slice(-32))
        } catch (err) {
            setError(
                err instanceof Error && err.name === "AbortError"
                    ? "La mesure a dépassé 5 secondes. Supabase ou le runtime local répond trop lentement."
                    : err instanceof Error ? err.message : "Erreur inconnue pendant la mesure."
            )
        } finally {
            setIsRefreshing(false)
        }
    }, [])

    useEffect(() => {
        refreshMetrics()
    }, [refreshMetrics])

    const latestBars = useMemo(() => {
        const source = history.length > 0 ? history : report?.samples || []
        return source.length > 0 ? source : Array.from({ length: 8 }, (_, index) => ({ index, duration_ms: 0, ok: false }))
    }, [history, report])

    const maxDuration = Math.max(20, ...latestBars.map((sample) => sample.duration_ms))
    const metrics = report?.metrics
    const isOptimal = metrics?.scalability_status === "Optimal"

    return (
        <div className="container mx-auto px-4 py-12">
            <div className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                <div>
                    <h1 className="font-sans text-4xl font-black tracking-tight text-slate-900 flex items-center gap-3">
                        <Activity className="h-8 w-8 text-indigo-600" />
                        API <span className="text-indigo-600">MONITORING</span>
                    </h1>
                    <p className="text-slate-500 mt-2">
                        Mesures live de la route Supabase utilisée pour documenter la scalabilité du MVP.
                    </p>
                </div>

                <Button
                    onClick={refreshMetrics}
                    disabled={isRefreshing}
                    className="h-11 rounded-full bg-slate-900 px-6 font-bold text-white hover:bg-slate-800"
                >
                    <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
                    Mesurer maintenant
                </Button>
            </div>

            {error && (
                <div className="mb-8 flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
                    <AlertTriangle className="h-5 w-5" />
                    {error}
                </div>
            )}

            <div className="grid gap-6 md:grid-cols-4 mb-8">
                <Card className="border-slate-200 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-semibold text-slate-500 uppercase">Latence moyenne DB</CardTitle>
                        <Zap className="h-4 w-4 text-emerald-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-slate-900">{formatMs(metrics?.database_average_ms)}</div>
                        <p className="text-xs text-slate-500 font-medium mt-1">Moyenne sur {metrics?.sample_count || 0} requêtes</p>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-semibold text-slate-500 uppercase">Latence P90 DB</CardTitle>
                        <Clock className="h-4 w-4 text-indigo-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-slate-900">{formatMs(metrics?.database_p90_ms)}</div>
                        <p className="text-xs text-slate-500 font-medium mt-1">Cible MVP &lt; {metrics?.target_threshold_ms || 100} ms</p>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-semibold text-slate-500 uppercase">Durée route API</CardTitle>
                        <Server className="h-4 w-4 text-violet-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-slate-900">{formatMs(metrics?.api_duration_ms)}</div>
                        <p className="text-xs text-slate-500 font-medium mt-1">Route `/api/health/performance`</p>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-semibold text-slate-500 uppercase">Statut scalabilité</CardTitle>
                        {isOptimal ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        ) : (
                            <AlertTriangle className="h-4 w-4 text-amber-500" />
                        )}
                    </CardHeader>
                    <CardContent>
                        <div className={isOptimal ? "text-3xl font-black text-emerald-600" : "text-3xl font-black text-amber-600"}>
                            {metrics?.scalability_status || "--"}
                        </div>
                        <p className="text-xs text-slate-500 font-medium mt-1">Basé sur le P90 mesuré</p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-8 lg:grid-cols-[1.4fr_0.8fr]">
                <Card className="border-slate-200 shadow-sm">
                    <CardHeader>
                        <CardTitle className="text-slate-900 font-bold">Échantillons Supabase live</CardTitle>
                        <p className="text-sm text-slate-500">
                            Chaque barre correspond à une requête HEAD sur la table `products`.
                        </p>
                    </CardHeader>
                    <CardContent>
                        <div className="h-72 flex items-end gap-[5px] w-full pt-4">
                            {latestBars.map((sample, index) => {
                                const height = sample.duration_ms > 0 ? Math.max(8, (sample.duration_ms / maxDuration) * 100) : 8
                                return (
                                    <div
                                        key={`${sample.index}-${index}`}
                                        className={`group relative flex-1 rounded-t-sm transition-colors ${
                                            sample.ok ? "bg-emerald-500 hover:bg-emerald-400" : "bg-slate-200"
                                        }`}
                                        style={{ height: `${height}%` }}
                                    >
                                        <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 bg-slate-900 text-white text-xs px-2 py-1 rounded pointer-events-none transition-opacity">
                                            {formatMs(sample.duration_ms)}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                        <div className="flex justify-between text-xs font-semibold text-slate-400 mt-4 border-t border-slate-100 pt-2">
                            <span>Historique session</span>
                            <span>{history.length} mesures conservées</span>
                        </div>
                    </CardContent>
                </Card>

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-6">
                    <h3 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                        <Database className="h-4 w-4 text-slate-500" />
                        Trace de preuve
                    </h3>
                    <code className="block w-full whitespace-pre-wrap break-words bg-slate-900 text-emerald-400 p-4 rounded-lg text-xs font-mono shadow-inner">
                        {`[${report?.timestamp || "en attente"}] [INFO] GET /api/health/performance
[SOURCE] ${metrics?.source || "--"}
[QUERY] ${metrics?.query || "--"}
[AVG] ${formatMs(metrics?.database_average_ms)}
[P50] ${formatMs(metrics?.database_p50_ms)}
[P90] ${formatMs(metrics?.database_p90_ms)}
[STATUS] ${metrics?.scalability_status || "--"}`}
                    </code>
                    <p className="mt-4 text-sm text-slate-500">
                        Cette trace peut être capturée en annexe pour distinguer une preuve mesurée d'une donnée de démonstration.
                    </p>
                </div>
            </div>
        </div>
    )
}
