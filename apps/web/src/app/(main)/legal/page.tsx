'use client';

import { Shield, Scale, FileText, MapPin, IndianRupee, Heart } from 'lucide-react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { GradientText } from '@/components/ui/gradient-text';
import { Badge } from '@/components/ui/badge';

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
};

const BLOCKED_STATES = [
  'Telangana', 'Andhra Pradesh', 'Assam', 'Odisha', 'Sikkim',
  'Nagaland', 'Tamil Nadu', 'Karnataka',
];

export default function LegalPage() {
  return (
    <motion.div
      className="space-y-6 max-w-3xl"
      variants={stagger}
      initial="hidden"
      animate="visible"
    >
      <motion.div variants={fadeUp}>
        <GradientText as="h1" className="text-2xl font-bold">
          Legal & Compliance
        </GradientText>
        <p className="text-sm text-slate-400 mt-1">
          SkillWin operates as a 100% skill-based gaming platform in compliance with Indian law.
        </p>
      </motion.div>

      {/* Skill Declaration */}
      <motion.div variants={fadeUp}>
        <Card>
          <CardContent className="py-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                <Shield className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-100 mb-2">
                  Skill-Based Gaming Declaration
                </h2>
                <div className="text-sm text-slate-400 space-y-2">
                  <p>
                    SkillWin is a platform for games of skill as defined under the Public Gambling Act, 1867
                    and upheld by the Supreme Court of India in <em>State of Andhra Pradesh v. K. Satyanarayana</em> (1968)
                    and <em>Dr. K.R. Lakshmanan v. State of Tamil Nadu</em> (1996).
                  </p>
                  <p>
                    All games on this platform — including Chess, Quiz, and Strategy games — are determined
                    entirely by player skill. There is <strong>zero random number generation (RNG)</strong>,
                    no element of chance, and no gambling.
                  </p>
                  <p>
                    Players compete using their cognitive ability, strategic thinking, and game knowledge.
                    Matchmaking is based on ELO ratings to ensure fair competition between similarly skilled players.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Tax Compliance */}
      <motion.div variants={fadeUp}>
        <Card>
          <CardContent className="py-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
                <IndianRupee className="w-5 h-5 text-accent" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-100 mb-2">
                  Tax Compliance
                </h2>
                <div className="text-sm text-slate-400 space-y-3">
                  <div className="flex items-start gap-3 bg-surface-200/20 rounded-lg p-3">
                    <Badge variant="warning">GST</Badge>
                    <div>
                      <p className="font-medium text-slate-200">28% GST on Entry Fees</p>
                      <p className="text-xs mt-0.5">
                        All tournament entry fees include 28% Goods and Services Tax as mandated by the
                        GST Council for online gaming platforms (effective October 2023).
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 bg-surface-200/20 rounded-lg p-3">
                    <Badge variant="info">TDS</Badge>
                    <div>
                      <p className="font-medium text-slate-200">30% TDS on Net Winnings</p>
                      <p className="text-xs mt-0.5">
                        Tax Deducted at Source (TDS) at 30% is applied on net winnings as per
                        Section 194BA of the Income Tax Act, 1961 (effective April 2023).
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* State Restrictions */}
      <motion.div variants={fadeUp}>
        <Card>
          <CardContent className="py-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-danger/20 flex items-center justify-center flex-shrink-0">
                <MapPin className="w-5 h-5 text-danger" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-100 mb-2">
                  State Restrictions
                </h2>
                <p className="text-sm text-slate-400 mb-3">
                  Players from the following states are restricted from participating in paid
                  tournaments due to state-specific gaming regulations:
                </p>
                <div className="flex flex-wrap gap-2">
                  {BLOCKED_STATES.map((state) => (
                    <Badge key={state} variant="danger">{state}</Badge>
                  ))}
                </div>
                <p className="text-xs text-slate-500 mt-3">
                  State restrictions are enforced via geofencing at registration and login.
                  Users from restricted states may access free practice modes only.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Property Prizes */}
      <motion.div variants={fadeUp}>
        <Card>
          <CardContent className="py-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-success/20 flex items-center justify-center flex-shrink-0">
                <Scale className="w-5 h-5 text-success" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-100 mb-2">
                  Property Prize Model
                </h2>
                <div className="text-sm text-slate-400 space-y-2">
                  <p>
                    Prize properties are <strong>pre-secured via escrow agreements</strong> with verified
                    property owners before any tournament launches. Prizes are NOT funded by pooled entry fees.
                  </p>
                  <p>
                    The platform operates a revenue-sharing model with property owners. Entry fees cover
                    platform operating costs and GST obligations.
                  </p>
                  <p>
                    Property transfer to winners follows standard Indian real estate transfer procedures
                    including registration, stamp duty, and legal documentation.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Responsible Gaming */}
      <motion.div variants={fadeUp}>
        <Card>
          <CardContent className="py-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-warning/20 flex items-center justify-center flex-shrink-0">
                <Heart className="w-5 h-5 text-warning" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-100 mb-2">
                  Responsible Gaming
                </h2>
                <div className="text-sm text-slate-400 space-y-2">
                  <p>
                    SkillWin is committed to responsible gaming practices:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-slate-500">
                    <li>Players must be 18 years or older</li>
                    <li>KYC (Aadhaar eKYC) verification required before withdrawals</li>
                    <li>Life system limits gameplay to 3 games per week (prevents excessive play)</li>
                    <li>Clear display of fees, taxes, and deductions at every step</li>
                    <li>No credit-based deposits — play only with your own funds</li>
                  </ul>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Age Restriction Notice */}
      <motion.div variants={fadeUp}>
        <div className="text-center py-4 text-xs text-slate-600">
          <p>
            SkillWin is intended for users aged 18 and above only.
            By using this platform, you confirm that you are of legal age and comply
            with applicable laws in your jurisdiction.
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}
