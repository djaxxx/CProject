'use client'

import { motion, useScroll, useTransform, type Variants } from "framer-motion"
import Link from "next/link"
import dynamic from "next/dynamic"
import { useRef } from "react"
import { Button } from "@/components/ui/button"
import { ArrowRight, Cpu, Zap, Shield, ChevronRight, Monitor, HardDrive, Gauge } from "lucide-react"

const GPU3D = dynamic(() => import("@/components/ui/gpu-3d").then((mod) => mod.GPU3D), {
  ssr: false,
  loading: () => <div className="h-[400px] w-full" />,
})

const ParticleGrid = dynamic(() => import("@/components/ui/particle-grid").then((mod) => mod.ParticleGrid), {
  ssr: false,
})

const StatsSection = dynamic(() => import("@/components/ui/stats-section").then((mod) => mod.StatsSection), {
  ssr: false,
  loading: () => <div className="h-36 w-full" />,
})

const easeOutCurve = [0.25, 0.46, 0.45, 0.94] as const

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.1, duration: 0.7, ease: easeOutCurve }
  })
}

const staggerContainer: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } }
}

export default function Home() {
  const heroRef = useRef(null)
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"]
  })
  const heroY = useTransform(scrollYProgress, [0, 1], [0, -100])
  const heroOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0])

  return (
    <main className="flex flex-col bg-white text-slate-900 overflow-x-hidden">

      {/* ========== HERO SECTION ========== */}
      <section ref={heroRef} className="relative min-h-screen flex items-center pt-20 overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white">
        {/* Particle Grid Background */}
        <ParticleGrid />

        {/* Subtle gradient orbs */}
        <div className="absolute top-[-15%] left-[-5%] w-[500px] h-[500px] rounded-full bg-indigo-100/40 blur-[120px] pointer-events-none" />
        <div className="absolute top-[5%] right-[-5%] w-[400px] h-[400px] rounded-full bg-violet-100/30 blur-[100px] pointer-events-none" />
        <div className="absolute bottom-[-10%] left-[40%] w-[300px] h-[300px] rounded-full bg-blue-100/20 blur-[100px] pointer-events-none" />

        <motion.div style={{ y: heroY, opacity: heroOpacity, willChange: 'transform, opacity' }} className="container mx-auto px-4 relative z-10">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Left: Text Content */}
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
              className="space-y-8"
            >
              {/* Badge */}
              <motion.div variants={fadeUp} custom={0} className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.15em] text-indigo-600">
                <span className="mr-3 flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
                </span>
                Marketplace Next-Gen
              </motion.div>

              {/* Main Title */}
              <motion.h1 variants={fadeUp} custom={1} className="font-sans text-5xl md:text-7xl lg:text-[5.5rem] font-black leading-[0.95] tracking-tight text-slate-900">
                <span className="block">BUILD</span>
                <span className="block">YOUR</span>
                <span className="block bg-gradient-to-r from-indigo-600 via-violet-500 to-purple-500 bg-clip-text text-transparent">
                  DREAM RIG
                </span>
              </motion.h1>

              {/* Description */}
              <motion.p variants={fadeUp} custom={2} className="max-w-lg text-lg text-slate-500 leading-relaxed">
                L&apos;écosystème ultime pour les passionnés de hardware.
                Estimez, montez et vendez avec{' '}
                <span className="text-slate-800 font-semibold">la confiance de la communauté</span>.
              </motion.p>

              {/* CTA Buttons */}
              <motion.div variants={fadeUp} custom={3} className="flex flex-col sm:flex-row gap-4 pt-2">
                <Button asChild size="lg" className="group h-14 px-8 text-base font-bold bg-slate-900 text-white hover:bg-slate-800 transition-all hover:scale-[1.02] shadow-xl shadow-slate-900/10 rounded-xl border-0">
                  <Link href="/market">
                    Commencer mon Setup
                    <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="h-14 px-8 text-base font-bold border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all hover:scale-[1.02] rounded-xl shadow-sm">
                  <Link href="/market/community">
                    Occasions Vérifiées
                  </Link>
                </Button>
              </motion.div>

              {/* Trust badges */}
              <motion.div variants={fadeUp} custom={4} className="flex items-center gap-6 pt-2">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Shield className="h-4 w-4 text-indigo-500" />
                  <span>Paiement Stripe sécurisé</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Gauge className="h-4 w-4 text-indigo-500" />
                  <span>Benchmark vérifié</span>
                </div>
              </motion.div>
            </motion.div>

            {/* Right: 3D GPU */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9, rotateY: -8 }}
              animate={{ opacity: 1, scale: 1, rotateY: 0 }}
              transition={{ delay: 0.6, duration: 1.0, ease: easeOutCurve }}
              className="relative hidden lg:block"
            >
              <GPU3D />
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* ========== FEATURES SECTION ========== */}
      <section className="relative py-28 bg-white overflow-hidden">
        <div className="container mx-auto px-4 relative z-10">
          {/* Section Header */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="text-center mb-20"
          >
            <span className="inline-block mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-indigo-500">
              Pourquoi RigMarket
            </span>
            <h2 className="font-sans text-4xl md:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 mb-6">
              La plateforme qui{' '}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-500 bg-clip-text text-transparent">
                change tout
              </span>
            </h2>
            <p className="max-w-2xl mx-auto text-lg text-slate-400">
              Des outils puissants alimentés par l&apos;IA pour construire, vérifier et échanger du hardware en toute confiance.
            </p>
          </motion.div>

          {/* Feature Cards */}
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: Cpu,
                title: "Compatibilité IA",
                desc: "Notre algorithme vérifie chaque composant pour assurer une synergie parfaite dans votre build.",
                iconBg: "bg-indigo-50",
                iconColor: "text-indigo-600",
                borderHover: "hover:border-indigo-200",
              },
              {
                icon: Zap,
                title: "Prix en Temps Réel",
                desc: "Analyse en direct des tendances du marché pour garantir le meilleur prix d'achat et de revente.",
                iconBg: "bg-amber-50",
                iconColor: "text-amber-600",
                borderHover: "hover:border-amber-200",
              },
              {
                icon: Shield,
                title: "Sûreté Garantie",
                desc: "Transactions sécurisées par Stripe et profils vendeurs vérifiés par nos experts hardware.",
                iconBg: "bg-emerald-50",
                iconColor: "text-emerald-600",
                borderHover: "hover:border-emerald-200",
              }
            ].map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.7 }}
              >
                <div className={`group relative h-full bg-white border border-slate-100 rounded-2xl p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-100 ${feature.borderHover}`}>
                  <div className="relative z-10">
                    <div className={`mb-6 inline-flex items-center justify-center w-14 h-14 rounded-2xl ${feature.iconBg} shadow-sm`}>
                      <feature.icon className={`h-7 w-7 ${feature.iconColor}`} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-3">
                      {feature.title}
                    </h3>
                    <p className="text-slate-400 leading-relaxed text-[15px] mb-6">
                      {feature.desc}
                    </p>
                    <div className="flex items-center text-sm font-semibold text-slate-300 group-hover:text-indigo-500 transition-colors">
                      En savoir plus <ChevronRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ========== DIVIDER ========== */}
      <div className="container mx-auto px-4">
        <div className="h-[1px] bg-gradient-to-r from-transparent via-slate-200 to-transparent" />
      </div>

      {/* ========== HOW IT WORKS ========== */}
      <section className="relative py-28 bg-slate-50/50 overflow-hidden">
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-20"
          >
            <span className="inline-block mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-indigo-500">
              Comment ça marche
            </span>
            <h2 className="font-sans text-4xl md:text-5xl lg:text-6xl font-black tracking-tight text-slate-900">
              3 étapes vers le{' '}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-500 bg-clip-text text-transparent">
                build parfait
              </span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-10 relative">
            {/* Connection line */}
            <div className="hidden md:block absolute top-[52px] left-[17%] right-[17%] h-[2px] bg-gradient-to-r from-indigo-200 via-violet-200 to-indigo-200" />

            {[
              {
                step: "01",
                icon: Monitor,
                title: "Explorez le catalogue",
                desc: "Parcourez des milliers de composants vérifiés avec des prix en temps réel et des benchmarks détaillés.",
              },
              {
                step: "02",
                icon: HardDrive,
                title: "Composez votre Rig",
                desc: "Notre IA vérifie la compatibilité en temps réel et optimise votre configuration pour le meilleur rapport perf/prix.",
              },
              {
                step: "03",
                icon: Zap,
                title: "Achetez en confiance",
                desc: "Paiement sécurisé, vérification vendeur et garantie RigMarket pour chaque transaction.",
              }
            ].map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15, duration: 0.7 }}
                className="relative text-center"
              >
                {/* Step orb */}
                <div className="relative mx-auto mb-8 w-[104px] h-[104px] rounded-full bg-white border border-slate-200 flex items-center justify-center shadow-lg shadow-slate-100">
                  <step.icon className="h-8 w-8 text-indigo-600" />
                  <div className="absolute -top-1 -right-1 w-8 h-8 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center font-sans shadow-md">
                    {step.step}
                  </div>
                </div>

                <h3 className="text-lg font-bold text-slate-900 mb-3">
                  {step.title}
                </h3>
                <p className="text-slate-400 text-[15px] leading-relaxed max-w-xs mx-auto">
                  {step.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ========== STATS SECTION ========== */}
      <section className="relative py-28 bg-white overflow-hidden">
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <span className="inline-block mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-indigo-500">
              RigMarket en chiffres
            </span>
            <h2 className="font-sans text-4xl md:text-5xl font-black tracking-tight text-slate-900">
              Une communauté qui{' '}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-500 bg-clip-text text-transparent">
                grandit
              </span>
            </h2>
          </motion.div>

          <StatsSection />
        </div>
      </section>

      {/* ========== DIVIDER ========== */}
      <div className="container mx-auto px-4">
        <div className="h-[1px] bg-gradient-to-r from-transparent via-slate-200 to-transparent" />
      </div>

      {/* ========== CTA SECTION ========== */}
      <section className="relative py-28 bg-slate-50/50 overflow-hidden">
        <div className="container mx-auto px-4 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            {/* CTA Card */}
            <div className="relative max-w-4xl mx-auto bg-white border border-slate-100 rounded-3xl p-12 md:p-20 shadow-2xl shadow-slate-100 overflow-hidden">
              {/* Subtle gradient accent at top */}
              <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500" />

              <h2 className="font-sans text-4xl md:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 mb-6">
                Prêt à builder le{' '}
                <span className="bg-gradient-to-r from-indigo-600 via-violet-500 to-purple-500 bg-clip-text text-transparent">
                  futur
                </span>{' '}
                ?
              </h2>
              <p className="max-w-2xl mx-auto text-lg text-slate-400 mb-10 leading-relaxed">
                Rejoignez l&apos;élite des builders et découvrez la nouvelle référence du hardware PC.
                Votre prochain build commence ici.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button asChild size="lg" className="group h-14 px-10 text-base font-bold bg-slate-900 text-white hover:bg-slate-800 transition-all hover:scale-[1.02] shadow-xl shadow-slate-900/10 rounded-xl border-0">
                  <Link href="/market">
                    Ouvrir le Catalogue
                    <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="h-14 px-10 text-base font-bold border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all hover:scale-[1.02] rounded-xl shadow-sm">
                  <Link href="/sell">
                    Vendre mon Hardware
                  </Link>
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ========== FOOTER ========== */}
      <footer className="relative py-14 bg-white border-t border-slate-100">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50">
                <Cpu className="h-5 w-5 text-indigo-600" />
              </div>
              <span className="font-sans text-lg font-bold tracking-wider text-slate-900">
                RIG<span className="text-indigo-600">MARKET</span>
              </span>
            </div>
            <div className="flex items-center gap-8 text-sm text-slate-400">
              <Link href="/market" className="hover:text-slate-900 transition-colors">Catalogue</Link>
              <Link href="/market/community" className="hover:text-slate-900 transition-colors">Occasions</Link>
              <Link href="/dashboard" className="hover:text-slate-900 transition-colors">Mon Rig</Link>
              <Link href="/sell" className="hover:text-slate-900 transition-colors">Vendre</Link>
            </div>
            <div className="text-sm text-slate-300">
              © 2026 RigMarket. Tous droits réservés.
            </div>
          </div>
        </div>
      </footer>
    </main>
  )
}
