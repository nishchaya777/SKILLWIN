'use client';

import { motion } from 'framer-motion';
import { GlassCard } from '@/components/ui/glass-card';
import { GradientText } from '@/components/ui/gradient-text';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen flex items-center justify-center bg-bg-base px-4 py-12 overflow-hidden">
      {/* Subtle grid pattern overlay */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />

      {/* Radial glow behind card */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] h-[480px] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />

      <motion.div
        className="relative w-full max-w-md z-10"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        {/* Logo / Brand */}
        <div className="text-center mb-8">
          <GradientText
            as="h1"
            className="text-3xl font-bold font-heading tracking-tight"
          >
            SkillWin
          </GradientText>
          <p className="text-slate-400 mt-1 text-sm">
            Win Real Properties with Your Skills
          </p>
        </div>

        {/* Card */}
        <GlassCard padding="lg">
          {children}
        </GlassCard>
      </motion.div>
    </div>
  );
}
