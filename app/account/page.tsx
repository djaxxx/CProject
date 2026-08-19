import { AccountSettings } from "@/components/account/AccountSettings"

export default function AccountPage() {
    return (
        <div className="container mx-auto px-4 py-16">
            <h1 className="mb-12 font-inter text-5xl font-black tracking-tight text-slate-900">
                Mon <span className="text-primary italic">Compte</span>
            </h1>
            <div className="mx-auto max-w-4xl">
                <AccountSettings />
            </div>
        </div>
    )
}
