"use client";

import { motion } from "framer-motion";

function ElegantShape({
  className = "",
  delay = 0,
  width = 400,
  height = 100,
  rotate = 0,
  gradient = "from-white/[0.08]",
}: {
  className?: string;
  delay?: number;
  width?: number;
  height?: number;
  rotate?: number;
  gradient?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -150, rotate: rotate - 15 }}
      animate={{ opacity: 1, y: 0, rotate }}
      transition={{
        duration: 2.4,
        delay,
        ease: [0.23, 0.86, 0.39, 0.96],
        opacity: { duration: 1.2 },
      }}
      className={`absolute ${className}`}
    >
      <motion.div
        animate={{ y: [0, 55, 0] }}
        transition={{
          duration: 8,
          repeat: Number.POSITIVE_INFINITY,
          ease: "easeInOut",
        }}
        style={{ width, height }}
        className="relative"
      >
        <div
          className={`absolute inset-0 rounded-full bg-gradient-to-r to-transparent ${gradient} backdrop-blur-[2px] border-2 border-white/[0.25] shadow-[0_8px_40px_0_rgba(255,255,255,0.18)] after:absolute after:inset-0 after:rounded-full after:bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.28),transparent_70%)]`}
        />
      </motion.div>
    </motion.div>
  );
}

export function GeometricBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {/* Base gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/[0.07] via-transparent to-yellow-400/[0.07] blur-3xl" />

      {/* Floating shapes — true gold palette */}
      <ElegantShape
        delay={0.3}
        width={600}
        height={140}
        rotate={12}
        gradient="from-yellow-400/[0.50]"
        className="left-[-10%] md:left-[-5%] top-[15%] md:top-[20%]"
      />
      <ElegantShape
        delay={0.5}
        width={500}
        height={120}
        rotate={-15}
        gradient="from-yellow-300/[0.45]"
        className="right-[-5%] md:right-[0%] top-[65%] md:top-[70%]"
      />
      <ElegantShape
        delay={0.4}
        width={300}
        height={80}
        rotate={-8}
        gradient="from-yellow-500/[0.42]"
        className="left-[5%] md:left-[10%] bottom-[8%] md:bottom-[12%]"
      />
      <ElegantShape
        delay={0.6}
        width={220}
        height={60}
        rotate={20}
        gradient="from-yellow-400/[0.48]"
        className="right-[15%] md:right-[20%] top-[8%] md:top-[12%]"
      />
      <ElegantShape
        delay={0.7}
        width={160}
        height={44}
        rotate={-25}
        gradient="from-yellow-300/[0.40]"
        className="left-[20%] md:left-[28%] top-[4%] md:top-[8%]"
      />

      {/* Top + bottom fade to match bg */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#09090e] via-[#09090e]/20 to-[#09090e]/70 pointer-events-none" />
    </div>
  );
}
