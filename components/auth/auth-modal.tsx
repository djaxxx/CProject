"use client"

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useState } from "react"
import { createClient } from "@/utils/supabase/client"
import { useRouter } from "next/navigation"
import { Loader2, Mail, Lock, ShieldCheck, AlertCircle, Sparkles } from "lucide-react"

interface AuthModalProps {
    isOpen: boolean
    onClose: () => void
}

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
    const [isLoading, setIsLoading] = useState(false)
    const [isSignUp, setIsSignUp] = useState(false)
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [error, setError] = useState<string | null>(null)
    const router = useRouter()
    const supabase = createClient()

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsLoading(true)
        setError(null)

        try {
            if (isSignUp) {
                const { error } = await supabase.auth.signUp({
                    email,
                    password,
                })
                if (error) throw error
                onClose()
            } else {
                const { error } = await supabase.auth.signInWithPassword({
                    email,
                    password,
                })
                if (error) throw error
                router.refresh()
                onClose()
            }
        } catch (err: any) {
            setError(err.message)
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[420px] rounded-3xl border border-slate-200/80 bg-white p-7 text-slate-900 shadow-2xl shadow-slate-300/60 backdrop-blur-xl">
                <DialogHeader className="text-center sm:text-center">
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 shadow-inner">
                        <ShieldCheck className="h-6 w-6 text-indigo-600" />
                    </div>
                    <DialogTitle className="text-2xl font-black tracking-tight text-slate-900 font-inter">
                        {isSignUp ? "Créer un compte" : "Connexion"}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-slate-500 mt-1">
                        {isSignUp
                            ? "Rejoignez la communauté pour composer et vendre vos configurations."
                            : "Connectez-vous pour accéder à vos Rigs et annonces sauvegardées."}
                    </DialogDescription>
                </DialogHeader>

                {error && (
                    <div className="my-2 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                        <AlertCircle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
                        <p>{error}</p>
                    </div>
                )}

                <form onSubmit={handleAuth} className="grid gap-4 py-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="modal-email" className="text-xs font-bold uppercase tracking-wider text-slate-700">
                            Adresse Email
                        </Label>
                        <div className="relative">
                            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <Input
                                id="modal-email"
                                type="email"
                                placeholder="vous@exemple.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="h-10 pl-10 rounded-xl border-slate-200 bg-slate-50/70 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 font-medium text-sm"
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="modal-password" className="text-xs font-bold uppercase tracking-wider text-slate-700">
                            Mot de passe
                        </Label>
                        <div className="relative">
                            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <Input
                                id="modal-password"
                                type="password"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="h-10 pl-10 rounded-xl border-slate-200 bg-slate-50/70 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 font-medium text-sm"
                                required
                            />
                        </div>
                    </div>

                    <Button 
                        type="submit" 
                        className="w-full h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-md shadow-indigo-500/20 transition-all active:scale-[0.98] mt-2" 
                        disabled={isLoading}
                    >
                        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {isSignUp ? "Créer mon compte" : "Se connecter"}
                    </Button>
                </form>

                <div className="text-center pt-2 border-t border-slate-100">
                    <button
                        type="button"
                        onClick={() => {
                            setError(null)
                            setIsSignUp(!isSignUp)
                        }}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline transition-colors"
                    >
                        {isSignUp
                            ? "Déjà un compte ? Se connecter"
                            : "Pas encore de compte ? S'inscrire"}
                    </button>
                </div>
            </DialogContent>
        </Dialog>
    )
}
