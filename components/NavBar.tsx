"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Cpu, LayoutDashboard, ShoppingCart, Home } from "lucide-react"
import { AuthButton } from "@/components/auth-button"

export function NavBar() {
    const pathname = usePathname()

    const navItems = [
        { name: "Home", href: "/", icon: Home },
        { name: "Market", href: "/market", icon: ShoppingCart },
        { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    ]

    return (
        <nav className="fixed top-0 left-0 right-0 z-50 border-b border-white/10 bg-slate-950/70 backdrop-blur-md">
            <div className="container mx-auto flex h-16 items-center justify-between px-4">
                <Link href="/" className="flex items-center gap-2">
                    <Cpu className="h-6 w-6 text-primary" />
                    <span className="font-orbitron text-xl font-bold tracking-wider text-white">
                        RIG<span className="text-primary">MARKET</span>
                    </span>
                </Link>

                <div className="flex items-center gap-6">
                    {navItems.map((item) => {
                        const Icon = item.icon
                        const isActive = pathname === item.href
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    "flex items-center gap-2 text-sm font-medium transition-colors hover:text-primary",
                                    isActive ? "text-primary" : "text-muted-foreground"
                                )}
                            >
                                <Icon className="h-4 w-4" />
                                <span className="hidden sm:inline">{item.name}</span>
                            </Link>
                        )
                    })}
                    <AuthButton />
                </div>
            </div>
        </nav>
    )
}
