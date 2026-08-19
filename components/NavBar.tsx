"use client"


import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { Cpu, LayoutDashboard, ShoppingCart, Home, User } from "lucide-react"
import { useRig } from "@/context/rig-context"


export function NavBar() {
    const pathname = usePathname()
    const isHomePage = pathname === "/"
    const [scrolled, setScrolled] = useState(false)

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 50)
        }
        window.addEventListener("scroll", handleScroll)
        return () => window.removeEventListener("scroll", handleScroll)
    }, [])

    const navItems = [
        { name: "Accueil", href: "/", icon: Home },
        { name: "Catalogue (Builder)", href: "/market", icon: ShoppingCart },
        { name: "Occasions", href: "/market/community", icon: User },
        { name: "Mon Rig", href: "/dashboard", icon: LayoutDashboard },
    ]

    // On the homepage, navbar is transparent until scrolled
    const navBg = isHomePage
        ? scrolled
            ? "bg-white/80 border-slate-200"
            : "bg-white/40 border-transparent"
        : "bg-white/80 border-slate-200"

    const textColor = "text-slate-900"
    const mutedColor = "text-slate-500"
    const activeColor = "text-indigo-600"
    const hoverColor = "hover:text-indigo-600"

    return (
        <nav className={cn(
            "fixed top-0 left-0 right-0 z-50 border-b backdrop-blur-xl transition-all duration-500",
            navBg
        )}>
            <div className="container mx-auto flex h-16 items-center justify-between px-4">
                <Link href="/" className="flex items-center gap-2">
                    <div className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-lg",
                        "bg-indigo-50"
                    )}>
                        <Cpu className={cn("h-5 w-5", "text-indigo-600")} />
                    </div>
                    <span className={cn("font-sans text-xl font-bold tracking-wider", textColor)}>
                        RIG<span className="text-indigo-600">MARKET</span>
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
                                    "flex items-center gap-2 text-sm font-medium transition-colors",
                                    hoverColor,
                                    isActive ? activeColor : mutedColor
                                )}
                            >
                                <Icon className="h-4 w-4" />
                                <span className="hidden sm:inline">{item.name}</span>
                            </Link>
                        )
                    })}

                </div>

                <div className="flex items-center gap-4">
                    <Link href="/account">
                        <div className={cn(
                            "flex h-10 w-10 items-center justify-center rounded-full border transition-all",
                            "border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600"
                        )}>
                            <User className="h-5 w-5" />
                        </div>
                    </Link>
                </div>
            </div>
        </nav>
    )
}
