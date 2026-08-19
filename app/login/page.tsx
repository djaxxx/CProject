import { headers } from "next/headers"
import { createClient } from "@/utils/supabase/server"
import { redirect } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"

export default function LoginPage({
    searchParams,
}: {
    searchParams: { message: string }
}) {
    const signIn = async (formData: FormData) => {
        "use server"

        const email = formData.get("email") as string
        const password = formData.get("password") as string
        const supabase = createClient()

        const { error } = await supabase.auth.signInWithPassword({
            email,
            password,
        })

        if (error) {
            return redirect(`/login?message=${encodeURIComponent(error.message)}`)
        }

        return redirect("/dashboard")
    }

    const signUp = async (formData: FormData) => {
        "use server"

        const origin = headers().get("origin")
        const email = formData.get("email") as string
        const password = formData.get("password") as string
        const supabase = createClient()

        const { error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                emailRedirectTo: `${origin}/auth/callback`,
            },
        })

        if (error) {
            return redirect(`/login?message=${encodeURIComponent(error.message)}`)
        }

        return redirect("/login?message=Check email to continue sign in process")
    }

    return (
        <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4">
            <Card className="w-full max-w-md border-white/10 bg-slate-900/50 backdrop-blur-sm">
                <CardHeader className="space-y-1">
                    <CardTitle className="font-sans text-2xl font-bold text-center">Sign In</CardTitle>
                    <CardDescription className="text-center">
                        Enter your email and password to access your rig
                    </CardDescription>
                </CardHeader>
                <form className="animate-in flex-1 flex flex-col w-full justify-center gap-2 text-foreground">
                    <CardContent className="grid gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                name="email"
                                placeholder="name@example.com"
                                type="email"
                                required
                                className="bg-slate-950/50 border-white/10"
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="password">Password</Label>
                            <Input
                                id="password"
                                name="password"
                                type="password"
                                required
                                className="bg-slate-950/50 border-white/10"
                            />
                        </div>
                        {searchParams?.message && (
                            <p className="mt-4 bg-foreground/10 p-4 text-center text-foreground">
                                {searchParams.message}
                            </p>
                        )}
                    </CardContent>
                    <CardFooter className="flex flex-col gap-2">
                        <Button formAction={signIn} className="w-full bg-primary text-slate-950 hover:bg-primary/90">
                            Sign In
                        </Button>
                        <Button
                            formAction={signUp}
                            variant="outline"
                            className="w-full border-white/10 hover:bg-white/5"
                        >
                            Sign Up
                        </Button>
                    </CardFooter>
                </form>
            </Card>
        </div>
    )
}
