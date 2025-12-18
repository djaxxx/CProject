import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowRight, Cpu, Zap, Shield } from "lucide-react"

export default function Home() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center bg-slate-950 text-white">
      {/* Hero Section */}
      <section className="container mx-auto flex flex-col items-center px-4 py-20 text-center md:py-32">
        <div className="mb-6 inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-sm font-medium text-primary backdrop-blur-sm">
          <span className="mr-2 flex h-2 w-2 rounded-full bg-primary"></span>
          Next-Gen PC Building
        </div>
        <h1 className="mb-6 max-w-4xl font-orbitron text-5xl font-bold leading-tight tracking-tight md:text-7xl lg:text-8xl">
          BUILD YOUR <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-cyan-400">DREAM RIG</span>
        </h1>
        <p className="mb-10 max-w-2xl text-lg text-muted-foreground md:text-xl">
          The ultimate marketplace for PC hardware enthusiasts. Estimate your build value, find the best deals, and showcase your rig.
        </p>
        <div className="flex flex-col gap-4 sm:flex-row">
          <Button asChild size="lg" className="bg-primary text-slate-950 hover:bg-primary/90 font-bold text-lg px-8 h-14">
            <Link href="/market">
              Estimez votre PC <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="border-white/20 bg-white/5 text-white hover:bg-white/10 h-14 px-8">
            <Link href="/dashboard">
              View My Rig
            </Link>
          </Button>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto grid gap-8 px-4 py-16 md:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm transition-colors hover:border-primary/30">
          <Cpu className="mb-4 h-10 w-10 text-primary" />
          <h3 className="mb-2 font-orbitron text-xl font-bold">Smart Compatibility</h3>
          <p className="text-muted-foreground">
            Automatically check compatibility between parts to ensure a seamless build process.
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm transition-colors hover:border-primary/30">
          <Zap className="mb-4 h-10 w-10 text-primary" />
          <h3 className="mb-2 font-orbitron text-xl font-bold">Real-time Pricing</h3>
          <p className="text-muted-foreground">
            Get the latest market prices and find the best deals across multiple retailers.
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm transition-colors hover:border-primary/30">
          <Shield className="mb-4 h-10 w-10 text-primary" />
          <h3 className="mb-2 font-orbitron text-xl font-bold">Verified Sellers</h3>
          <p className="text-muted-foreground">
            Buy with confidence from our community of verified hardware enthusiasts.
          </p>
        </div>
      </section>
    </div>
  )
}
