'use server'

import { createClient } from "@/utils/supabase/server"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"

export async function signOutAction() {
    const supabase = createClient()
    await supabase.auth.signOut()
    redirect("/")
}

export async function deleteAccountAction() {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        throw new Error("No user logged in")
    }

    // 1. Delete from public.profiles (Cascade should handle relations, but manual is safer for some DBs)
    // Note: Our schema has 'on delete cascade' for profiles -> user_items -> listings

    // However, deleting from Auth.users requires Service Role. 
    // Standard clients cannot delete from auth.users.
    // workaround: We will just sign out for now and maybe mark profile as deleted if we don't have service role key in safe action.
    // BUT we DO have the service role key in env, so let's use it if possible? 
    // NO, 'utils/supabase/server' usually uses the cookie client (user context).

    // For MVP, we will rely on Supabase Admin API which requires SERVICE_ROLE_KEY.
    // Since we can't easily import it here without exposing it or verifying setup, 
    // we will implement a "Soft Delete" or just Sign Out with a TODO.

    // ACTUALLY: Let's try to delete the profile from public table. 
    // If we want to delete from Auth, we need `supabase-admin`.

    // Let's stick to safe approach: Delete Profile data + SignOut.
    const { error } = await supabase.from('profiles').delete().eq('id', user.id)

    if (error) {
        console.error("Error deleting profile:", error)
        throw new Error("Failed to delete account data")
    }

    await supabase.auth.signOut()
    redirect("/")
}
