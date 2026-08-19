'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useInView } from 'framer-motion'

function AnimatedCounter({ target, suffix = '', prefix = '' }: { target: number; suffix?: string; prefix?: string }) {
  const [count, setCount] = useState(0)
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true })

  useEffect(() => {
    if (!isInView) return
    const duration = 2000
    const steps = 60
    const increment = target / steps
    let current = 0
    const timer = setInterval(() => {
      current += increment
      if (current >= target) {
        setCount(target)
        clearInterval(timer)
      } else {
        setCount(Math.floor(current))
      }
    }, duration / steps)
    return () => clearInterval(timer)
  }, [isInView, target])

  return (
    <span ref={ref} className="font-sans tabular-nums">
      {prefix}{count.toLocaleString()}{suffix}
    </span>
  )
}

export function StatsSection() {
  const stats = [
    { value: 2847, suffix: '+', label: 'Composants listés', icon: '🔧' },
    { value: 15, suffix: 'k+', label: 'Builders actifs', icon: '👥' },
    { value: 98, suffix: '%', label: 'Satisfaction client', icon: '⭐' },
    { value: 24, suffix: '/7', label: 'Support technique', icon: '🛡️' },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
      {stats.map((stat, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.1, duration: 0.6 }}
          viewport={{ once: true }}
          className="group relative"
        >
          <div className="relative bg-white border border-slate-100 rounded-2xl p-6 text-center transition-all duration-500 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-500/5 hover:-translate-y-1">
            <div className="relative z-10">
              <div className="text-2xl mb-3">{stat.icon}</div>
              <div className="text-3xl md:text-4xl font-bold text-slate-900 mb-2">
                <AnimatedCounter target={stat.value} suffix={stat.suffix} />
              </div>
              <div className="text-sm text-slate-400 font-medium">{stat.label}</div>
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  )
}
