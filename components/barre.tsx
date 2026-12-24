'use client'

import { useEffect, useState } from 'react'

export function allerA(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}

/** Sur téléphone, le prix est sous le formulaire : cette barre le garde visible jusqu'à ce qu'on l'atteigne. */
export function Barre({ cible, children }: { cible: string; children: React.ReactNode }) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const element = document.getElementById(cible)
    if (!element) return
    const o = new IntersectionObserver(([e]) => setVisible(!e.isIntersecting && e.boundingClientRect.top > 0), { rootMargin: '0px 0px -120px 0px' })
    o.observe(element)
    return () => o.disconnect()
  }, [cible])
  if (!visible) return null
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-carte pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgb(0_0_0/0.08)] lg:hidden">
      <button type="button" onClick={() => allerA(cible)} className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-2 text-left">
        {children}
      </button>
    </div>
  )
}
