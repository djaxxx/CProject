'use client'

import { useRig } from "@/context/rig-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Cpu, DollarSign, Monitor, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import Image from "next/image"

export function DashboardContent() {
    const { items, removeFromRig, totalValue } = useRig()

    return (
        <div className="container mx-auto px-4 py-8">
            <h1 className="mb-8 font-orbitron text-4xl font-bold text-white">
                MY <span className="text-primary">RIG</span>
            </h1>

            {/* Stats Cards */}
            <div className="mb-8 grid gap-4 md:grid-cols-3">
                <Card className="border-white/10 bg-slate-900/50 backdrop-blur-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Total Value</CardTitle>
                        <DollarSign className="h-4 w-4 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-white">
                            {totalValue.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}
                        </div>
                        <p className="text-xs text-muted-foreground">Estimated market value</p>
                    </CardContent>
                </Card>
                <Card className="border-white/10 bg-slate-900/50 backdrop-blur-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Components</CardTitle>
                        <Cpu className="h-4 w-4 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-white">{items.length}</div>
                        <p className="text-xs text-muted-foreground">Total parts in your rig</p>
                    </CardContent>
                </Card>
                <Card className="border-white/10 bg-slate-900/50 backdrop-blur-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Status</CardTitle>
                        <Monitor className="h-4 w-4 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-white">
                            {items.length > 0 ? "Building" : "Empty"}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {items.length > 0 ? "Components selected" : "Start adding parts"}
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Components Table */}
            <Card className="border-white/10 bg-slate-900/50 backdrop-blur-sm">
                <CardHeader>
                    <CardTitle className="font-orbitron text-xl">Components List</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow className="border-white/10 hover:bg-white/5">
                                <TableHead className="text-muted-foreground">Image</TableHead>
                                <TableHead className="text-muted-foreground">Component</TableHead>
                                <TableHead className="text-muted-foreground">Category</TableHead>
                                <TableHead className="text-right text-muted-foreground">Est. Value</TableHead>
                                <TableHead className="text-right text-muted-foreground">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {items.length > 0 ? (
                                items.map((item) => (
                                    <TableRow key={item.product.id} className="border-white/10 hover:bg-white/5">
                                        <TableCell>
                                            <div className="relative h-12 w-12 overflow-hidden rounded bg-slate-800">
                                                {item.product.image_url && (
                                                    <Image
                                                        src={item.product.image_url}
                                                        alt={item.product.name}
                                                        fill
                                                        className="object-cover"
                                                    />
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="font-medium text-white">
                                            <div className="flex flex-col">
                                                <span>{item.product.name}</span>
                                                <span className="text-xs text-muted-foreground">{item.product.brand}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="capitalize text-slate-400">{item.product.category_id}</TableCell>
                                        <TableCell className="text-right font-mono text-primary">
                                            {item.product.market_price_min?.toLocaleString("fr-FR", { style: "currency", currency: "EUR" }) || "-"}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="text-slate-400 hover:text-red-400 hover:bg-red-400/10"
                                                onClick={() => removeFromRig(item.product.id)}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                                        No components added yet. Go to the market to build your rig.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
