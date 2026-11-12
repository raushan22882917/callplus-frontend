"use client"

import * as React from "react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"

interface VoiceOrbProps {
  className?: string
  isListening?: boolean
  isSpeaking?: boolean
  size?: "sm" | "md" | "lg"
}

export function VoiceOrb({
  className,
  isListening = true,
  isSpeaking = false,
  size = "md",
}: VoiceOrbProps) {
  const sizeMap = {
    sm: "w-20 h-20",
    md: "w-32 h-32",
    lg: "w-44 h-44",
  }

  return (
    <div
      className={cn(
        "relative flex items-center justify-center select-none",
        sizeMap[size],
        className
      )}
    >
      {/* Outer Ripple 1 */}
      <motion.div
        animate={{
          scale: isSpeaking ? [1, 1.45, 1] : isListening ? [1, 1.15, 1] : 1,
          opacity: isSpeaking ? [0.4, 0.1, 0.4] : [0.2, 0.05, 0.2],
        }}
        transition={{
          duration: isSpeaking ? 1.4 : 2.5,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="absolute inset-0 rounded-full bg-emerald-500 blur-xl"
      />

      {/* Outer Ripple 2 (Amber accent) */}
      <motion.div
        animate={{
          scale: isSpeaking ? [1.1, 1.35, 1.1] : [1, 1.08, 1],
          opacity: isSpeaking ? [0.3, 0.05, 0.3] : [0.15, 0.03, 0.15],
          rotate: [0, 180, 360],
        }}
        transition={{
          duration: 3.5,
          repeat: Infinity,
          ease: "linear",
        }}
        className="absolute inset-2 rounded-full bg-gradient-to-tr from-amber-400 via-emerald-500 to-transparent blur-lg"
      />

      {/* Core Glowing Orb */}
      <motion.div
        animate={{
          scale: isSpeaking ? [0.96, 1.05, 0.96] : [0.98, 1.02, 0.98],
        }}
        transition={{
          duration: isSpeaking ? 0.8 : 2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="relative w-full h-full rounded-full bg-gradient-to-br from-emerald-500 via-emerald-600 to-amber-600 p-[3px] shadow-lg shadow-emerald-600/30 flex items-center justify-center overflow-hidden"
      >
        {/* Core Daylight Lens */}
        <div className="w-full h-full rounded-full bg-white flex items-center justify-center relative overflow-hidden">
          {/* Internal Swirling Wave */}
          <motion.div
            animate={{
              rotate: [0, 360],
              scale: isSpeaking ? [1, 1.25, 1] : [1, 1.05, 1],
            }}
            transition={{
              rotate: { duration: 6, repeat: Infinity, ease: "linear" },
              scale: { duration: 1.2, repeat: Infinity, ease: "easeInOut" },
            }}
            className="w-3/4 h-3/4 rounded-full bg-gradient-to-tr from-emerald-100 via-amber-100 to-emerald-200/60 blur-xs"
          />

          {/* Central Active Indicator Dot */}
          <div className="absolute w-4 h-4 rounded-full bg-emerald-600 shadow-sm flex items-center justify-center">
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
          </div>
        </div>
      </motion.div>
    </div>
  )
}
