'use client'

import { useRef } from 'react'
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'

export function GPU3D() {
  const containerRef = useRef<HTMLDivElement>(null)
  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)

  const rotateX = useSpring(useTransform(mouseY, [-300, 300], [15, -15]), { stiffness: 100, damping: 30 })
  const rotateY = useSpring(useTransform(mouseX, [-300, 300], [-15, 15]), { stiffness: 100, damping: 30 })

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2
    mouseX.set(e.clientX - centerX)
    mouseY.set(e.clientY - centerY)
  }

  const handleMouseLeave = () => {
    mouseX.set(0)
    mouseY.set(0)
  }

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full max-w-[550px] mx-auto h-[400px] flex items-center justify-center"
      style={{ perspective: '1500px' }}
    >
      <motion.div
        style={{ rotateX, rotateY, willChange: 'transform' }}
        className="relative w-full"
      >
        {/* Shadow beneath the GPU */}
        <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 w-[90%] h-16 bg-slate-300/40 blur-2xl rounded-[100%]" />

        {/* GPU Shroud (Outer premium aluminum body) */}
        <div className="relative w-full h-[280px] bg-gradient-to-br from-white via-slate-50 to-slate-200 rounded-[2.5rem] border border-white shadow-2xl shadow-slate-200/60 p-2.5 ring-1 ring-slate-900/5">
          
          {/* Inner dark frame / heatsink area */}
          <div className="relative w-full h-full bg-gradient-to-b from-slate-800 to-slate-950 rounded-[2rem] overflow-hidden border border-slate-700 shadow-[inset_0_4px_20px_rgba(0,0,0,0.5)]">
            
            {/* Heatsink grill background (repeating lines) */}
            <div 
              className="absolute inset-0 opacity-30" 
              style={{
                backgroundImage: 'repeating-linear-gradient(90deg, transparent, transparent 2px, rgba(255,255,255,0.15) 2px, rgba(255,255,255,0.15) 4px)'
              }}
            />

            {/* Top edge branding/lightbar */}
            <div className="absolute top-0 left-0 right-0 h-12 bg-gradient-to-b from-slate-900/90 to-transparent flex items-center px-8 justify-between z-20">
              <div className="flex gap-1.5">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="w-1.5 h-1.5 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.8)] animate-pulse" style={{ animationDelay: `${i * 0.2}s` }} />
                ))}
              </div>
              <div className="text-white/90 font-sans font-black tracking-tight text-lg flex items-center gap-2">
                RIGMARKET <span className="text-indigo-400 font-light opacity-50">|</span> RTX 5090
              </div>
            </div>

            {/* Dual Fans Container */}
            <div className="absolute inset-0 flex items-center justify-center gap-6 mt-4">
              
              {/* Fan 1 */}
              <div className="relative w-44 h-44 rounded-full bg-slate-900 border-[8px] border-slate-800 shadow-[inset_0_0_20px_rgba(0,0,0,0.8)] flex items-center justify-center z-10">
                {/* Spinning blades effect */}
                <div 
                  className="absolute inset-1 rounded-full gpu-fan-spin opacity-80"
                  style={{
                    background: 'conic-gradient(from 0deg, transparent 0deg 30deg, rgba(255,255,255,0.08) 30deg 60deg, transparent 60deg 90deg, rgba(255,255,255,0.08) 90deg 120deg, transparent 120deg 150deg, rgba(255,255,255,0.08) 150deg 180deg, transparent 180deg 210deg, rgba(255,255,255,0.08) 210deg 240deg, transparent 240deg 270deg, rgba(255,255,255,0.08) 270deg 300deg, transparent 300deg 330deg, rgba(255,255,255,0.08) 330deg 360deg)'
                  }}
                />
                {/* Fan hub */}
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-slate-200 to-slate-400 border border-slate-400 shadow-lg flex items-center justify-center z-20">
                  <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center border border-slate-700/50">
                    <div className="w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_12px_rgba(99,102,241,1)] animate-pulse" />
                  </div>
                </div>
              </div>

              {/* Fan 2 */}
              <div className="relative w-44 h-44 rounded-full bg-slate-900 border-[8px] border-slate-800 shadow-[inset_0_0_20px_rgba(0,0,0,0.8)] flex items-center justify-center z-10">
                {/* Spinning blades effect (reverse) */}
                <div 
                  className="absolute inset-1 rounded-full gpu-fan-spin-reverse opacity-80"
                  style={{
                    background: 'conic-gradient(from 0deg, transparent 0deg 30deg, rgba(255,255,255,0.08) 30deg 60deg, transparent 60deg 90deg, rgba(255,255,255,0.08) 90deg 120deg, transparent 120deg 150deg, rgba(255,255,255,0.08) 150deg 180deg, transparent 180deg 210deg, rgba(255,255,255,0.08) 210deg 240deg, transparent 240deg 270deg, rgba(255,255,255,0.08) 270deg 300deg, transparent 300deg 330deg, rgba(255,255,255,0.08) 330deg 360deg)'
                  }}
                />
                {/* Fan hub */}
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-slate-200 to-slate-400 border border-slate-400 shadow-lg flex items-center justify-center z-20">
                  <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center border border-slate-700/50">
                    <div className="w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_12px_rgba(99,102,241,1)] animate-pulse" />
                  </div>
                </div>
              </div>

            </div>
            
            {/* Geometric accents on the shroud */}
            <div className="absolute -left-12 top-1/2 -translate-y-1/2 w-32 h-64 bg-slate-800/30 rotate-12 blur-2xl pointer-events-none" />
            <div className="absolute -right-12 top-1/2 -translate-y-1/2 w-32 h-64 bg-slate-800/30 -rotate-12 blur-2xl pointer-events-none" />
          </div>
          
          {/* PCIe Connector visible at the bottom edge */}
          <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 w-[35%] h-3 bg-amber-200/90 rounded-b-sm flex items-end px-2 border border-amber-300/40 pb-[1px] gap-[2px] z-[-1]">
            {[...Array(40)].map((_, i) => (
              <div key={i} className="flex-1 h-1.5 bg-amber-500/40 rounded-[1px]" />
            ))}
          </div>

        </div>
      </motion.div>

      {/* Floating specs badges - Sleek pro style */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.8, duration: 0.6 }}
        className="absolute -left-4 top-16 bg-white/95 backdrop-blur-md border border-slate-200/80 rounded-full px-4 py-2 text-xs font-semibold text-slate-700 shadow-xl shadow-slate-200/50 flex items-center gap-2"
      >
        <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse" />
        21,760 CUDA
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 1.0, duration: 0.6 }}
        className="absolute -right-6 top-8 bg-white/95 backdrop-blur-md border border-slate-200/80 rounded-full px-4 py-2 text-xs font-semibold text-slate-700 shadow-xl shadow-slate-200/50 flex items-center gap-2"
      >
        <div className="w-1.5 h-1.5 bg-violet-500 rounded-full animate-pulse" />
        32 GB GDDR7
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2, duration: 0.6 }}
        className="absolute -right-4 bottom-14 bg-white/95 backdrop-blur-md border border-slate-200/80 rounded-full px-4 py-2 text-xs font-semibold text-slate-700 shadow-xl shadow-slate-200/50 flex items-center gap-2"
      >
        <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse" />
        <span className="text-slate-900">600W</span> TDP
      </motion.div>
    </div>
  )
}
