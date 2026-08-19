"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/utils/supabase/client"
import { updateRigVisibility, updateProfile } from "@/actions/profile-actions"
import { signOutAction, deleteAccountAction } from "@/actions/auth-actions"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { LogOut, UserX, User, Eye, EyeOff, Save } from "lucide-react"
import { useRig } from "@/context/rig-context"

export function AccountSettings() {
    const { user } = useRig()
    const userEmail = user?.email || null

    const [isRigPublic, setIsRigPublic] = useState(true)
    const [username, setUsername] = useState("")
    const [bio, setBio] = useState("")
    const [loading, setLoading] = useState(false)
    const [isSaving, setIsSaving] = useState(false)

    useEffect(() => {
        if (user) {
            const fetchProfile = async () => {
                const supabase = createClient()
                const { data } = await supabase.from('profiles').select('is_rig_public, username, bio').eq('id', user.id).single()
                if (data) {
                    setIsRigPublic(data.is_rig_public)
                    setUsername(data.username || "")
                    setBio(data.bio || "")
                }
            }
            fetchProfile()
        }
    }, [user])

    const handlePrivacyToggle = async (checked: boolean) => {
        setIsRigPublic(checked)
        setLoading(true)
        await updateRigVisibility(checked)
        setLoading(false)
    }

    const handleSaveProfile = async () => {
        setIsSaving(true)
        await updateProfile({ username, bio })
        setIsSaving(false)
    }

    if (!user) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-center">
                <p className="text-slate-400">Veuillez vous connecter pour accéder aux paramètres.</p>
            </div>
        )
    }

    return (
        <div className="space-y-8 animate-in fade-in duration-700">
            <Card className="border-slate-100 bg-white shadow-xl shadow-slate-200/50 rounded-3xl overflow-hidden">
                <CardHeader className="bg-slate-50/50 border-b border-slate-100 p-8">
                    <CardTitle className="text-2xl font-black text-slate-900">Profil Public</CardTitle>
                    <CardDescription className="text-slate-500 font-medium">Ces informations sont visibles sur votre page de profil.</CardDescription>
                </CardHeader>
                <CardContent className="p-8 space-y-6">
                    <div className="grid gap-3">
                        <label htmlFor="username" className="text-xs font-black uppercase tracking-widest text-slate-400">Pseudo</label>
                        <input
                            id="username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="flex h-14 w-full rounded-xl border border-slate-100 bg-slate-50/30 px-4 py-2 text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all focus:bg-white"
                            placeholder="Votre pseudo unique"
                        />
                    </div>
                    <div className="grid gap-3">
                        <label htmlFor="bio" className="text-xs font-black uppercase tracking-widest text-slate-400">Bio</label>
                        <textarea
                            id="bio"
                            value={bio}
                            onChange={(e) => setBio(e.target.value)}
                            className="flex min-h-[120px] w-full rounded-xl border border-slate-100 bg-slate-50/30 px-4 py-3 text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all focus:bg-white"
                            placeholder="Quelques mots sur vous..."
                        />
                    </div>
                    <div className="flex justify-end pt-4">
                        <Button onClick={handleSaveProfile} disabled={isSaving} className="h-12 rounded-full px-8 bg-primary text-white hover:bg-primary/90 shadow-lg shadow-primary/20 transition-all active:scale-95">
                            <Save className="mr-2 h-4 w-4" />
                            {isSaving ? "Sauvegarde..." : "Enregistrer les modifications"}
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <Card className="border-slate-100 bg-white shadow-xl shadow-slate-200/50 rounded-3xl overflow-hidden">
                <CardHeader className="bg-slate-50/50 border-b border-slate-100 p-8">
                    <CardTitle className="text-2xl font-black text-slate-900">Paramètres du Compte</CardTitle>
                    <CardDescription className="text-slate-500 font-medium">Gérez la confidentialité et la sécurité de votre compte.</CardDescription>
                </CardHeader>
                <CardContent className="p-8 space-y-8">
                    <div className="flex items-center gap-6 rounded-2xl border border-slate-100 bg-slate-50/50 p-6">
                        <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-100">
                            <User className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                            <p className="text-xs font-black uppercase tracking-widest text-slate-400 mb-1">Adresse Email</p>
                            <p className="text-lg font-black text-slate-900">{userEmail}</p>
                        </div>
                    </div>

                    <div className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                {isRigPublic ? <Eye className="h-4 w-4 text-emerald-500" /> : <EyeOff className="h-4 w-4 text-slate-400" />}
                                <span className="font-bold text-slate-900">Visibilité du Rig</span>
                            </div>
                            <p className="text-sm text-slate-500 font-medium">
                                {isRigPublic
                                    ? "Votre configuration est visible par tous."
                                    : "Seul vous pouvez voir votre configuration."}
                            </p>
                        </div>
                        <Switch
                            checked={isRigPublic}
                            onCheckedChange={handlePrivacyToggle}
                            disabled={loading}
                        />
                    </div>
                </CardContent>
                <CardFooter className="flex flex-col gap-4 border-t border-slate-100 p-8 sm:flex-row sm:justify-between bg-slate-50/30">
                    <form action={signOutAction} className="w-full sm:w-auto">
                        <Button variant="outline" className="h-12 w-full rounded-full border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 sm:w-auto px-8 font-bold">
                            <LogOut className="mr-2 h-4 w-4" />
                            Se Déconnecter
                        </Button>
                    </form>

                    <form action={deleteAccountAction} className="w-full sm:w-auto">
                        <Button variant="destructive" className="h-12 w-full bg-rose-50 text-rose-600 border border-rose-100 hover:bg-rose-100 sm:w-auto px-8 font-bold rounded-full transition-all">
                            <UserX className="mr-2 h-4 w-4" />
                            Supprimer le Compte
                        </Button>
                    </form>
                </CardFooter>
            </Card>
        </div>
    )
}
