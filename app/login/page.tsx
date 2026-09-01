import { headers } from "next/headers"
import { createClient } from "@/utils/supabase/server"
import { redirect } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Mail, Lock, ShieldCheck, AlertCircle, ArrowRight, Sparkles } from "lucide-react"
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
        <div className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12 bg-slate-50/50">
            {/* Ambient Background Glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative w-full max-w-md">
                <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-8 shadow-2xl shadow-slate-200/60 backdrop-blur-xl">
                    
                    {/* Header with Brand Icon */}
                    <div className="text-center mb-8">
                        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 shadow-inner">
                            <ShieldCheck className="h-7 w-7 text-indigo-600" />
                        </div>
                        <h1 className="text-2xl font-black tracking-tight text-slate-900 font-inter">
                            Connexion à RIGMARKET
                        </h1>
                        <p className="mt-2 text-sm text-slate-500">
                            Accédez à votre espace pour gérer vos composants et annonces
                        </p>
                    </div>

                    {/* Alert Banner */}
                    {searchParams?.message && (
                        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/80 p-4 text-xs font-medium text-amber-900 animate-in fade-in slide-in-from-top-2 duration-300">
                            <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                            <p className="leading-relaxed">{searchParams.message}</p>
                        </div>
                    )}

                    <form className="space-y-5">
                        {/* Email Input */}
                        <div className="space-y-2">
                            <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-slate-700">
                                Adresse Email
                            </Label>
                            <div className="relative">
                                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                <Input
                                    id="email"
                                    name="email"
                                    placeholder="vous@exemple.com"
                                    type="email"
                                    required
                                    className="h-11 pl-10 rounded-xl border-slate-200 bg-slate-50/60 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all font-medium"
                                />
                            </div>
                        </div>

                        {/* Password Input */}
                        <div className="space-y-2">
                            <Label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-slate-700">
                                Mot de Passe
                            </Label>
                            <div className="relative">
                                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                <Input
                                    id="password"
                                    name="password"
                                    type="password"
                                    placeholder="••••••••"
                                    required
                                    className="h-11 pl-10 rounded-xl border-slate-200 bg-slate-50/60 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all font-medium"
                                />
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="pt-2 space-y-3">
                            <Button 
                                formAction={signIn} 
                                className="w-full h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-lg shadow-indigo-500/25 transition-all active:scale-[0.98] gap-2"
                            >
                                <span>Se Connecter</span>
                                <ArrowRight className="h-4 w-4" />
                            </Button>

                            <div className="relative flex items-center justify-center my-4">
                                <div className="absolute inset-0 flex items-center">
                                    <div className="w-full border-t border-slate-200" />
                                </div>
                                <span className="relative bg-white px-3 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                                    ou
                                </span>
                            </div>

                            <Button
                                formAction={signUp}
                                variant="outline"
                                className="w-full h-11 rounded-xl border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold shadow-sm transition-all"
                            >
                                Créer un nouveau compte
                            </Button>
                        </div>
                    </form>

                    {/* Footer Trust Note */}
                    <div className="mt-8 pt-6 border-t border-slate-100 text-center">
                        <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1.5 font-medium">
                            <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                            Authentification sécurisée avec Supabase Auth
                        </p>
                    </div>

                </div>
            </div>
        </div>
    )
}
