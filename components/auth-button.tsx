'use client'

import Link from "next/link"
import { createClient } from "@/utils/supabase/client"
import { Button } from "@/components/ui/button"
import { User } from "@supabase/supabase-js"
import { useEffect, useState } from "react"
import { LogOut, User as UserIcon } from "lucide-react"
import { useRouter } from "next/navigation"

export function AuthButton() {
    const [user, setUser] = useState<User | null>(null)
    const supabase = createClient()
    const router = useRouter()

    useEffect(() => {
        const getUser = async () => {
            const { data: { user } } = await supabase.auth.getUser()
            setUser(user)
        }
        getUser()

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user ?? null)
            router.refresh()
        })

        return () => subscription.unsubscribe()
    }, [supabase])

    const handleSignOut = async () => {
        await supabase.auth.signOut()
        router.refresh()
    }

    if (user) {
        return (
            <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 text-sm text-slate-400">
                    <UserIcon className="h-4 w-4" />
                    <span className="hidden sm:inline">{user.email}</span>
                </div>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleSignOut}
                    className="text-slate-400 hover:text-white hover:bg-white/10"
                >
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign Out
                </Button>
            </div>
        )
    }

    return (
        <Button asChild variant="default" size="sm" className="bg-primary text-slate-950 hover:bg-primary/90">
            <Link href="/login">
                Sign In
            </Link>
        </Button>
    )
}
