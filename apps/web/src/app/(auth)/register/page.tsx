'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { GlowButton } from '@/components/ui/glow-button';
import { ProgressBar } from '@/components/ui/progress-bar';
import { apiClient } from '@/lib/api-client';

interface Step1Data {
  username: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

interface Step2Data {
  displayName: string;
  dateOfBirth: string;
  state: string;
}

const stepVariants = {
  enter: { opacity: 0, x: 20 },
  center: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -20 },
};

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [step1, setStep1] = useState<Step1Data>({
    username: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  const [step2, setStep2] = useState<Step2Data>({
    displayName: '',
    dateOfBirth: '',
    state: '',
  });

  function handleStep1Change(field: keyof Step1Data, value: string) {
    setStep1((prev) => ({ ...prev, [field]: value }));
  }

  function handleStep2Change(field: keyof Step2Data, value: string) {
    setStep2((prev) => ({ ...prev, [field]: value }));
  }

  function goToStep2(e: FormEvent) {
    e.preventDefault();
    setError('');

    if (step1.password !== step1.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (step1.password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setStep(2);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await apiClient.post('/auth/register', {
        username: step1.username,
        email: step1.email,
        phone: step1.phone,
        password: step1.password,
        displayName: step2.displayName || undefined,
        dateOfBirth: step2.dateOfBirth,
        state: step2.state,
      });

      // Registration successful -- redirect to login
      router.push('/login?registered=true');
    } catch (err: any) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <h2 className="text-xl font-bold text-slate-100 mb-1">Create Account</h2>
      <p className="text-sm text-slate-400 mb-4">
        Step {step} of 2 &mdash; {step === 1 ? 'Account Details' : 'Personal Info'}
      </p>

      {/* Progress bar replacing the old step indicator */}
      <ProgressBar
        value={step === 1 ? 50 : 100}
        variant="gradient"
        size="sm"
        className="mb-6"
      />

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 p-3 bg-danger/10 border border-danger/20 rounded-lg"
        >
          <p className="text-sm text-danger-400">{error}</p>
        </motion.div>
      )}

      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.form
            key="step1"
            variants={stepVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25 }}
            onSubmit={goToStep2}
            className="space-y-4"
          >
            <Input
              label="Username"
              type="text"
              placeholder="Choose a username"
              value={step1.username}
              onChange={(e) => handleStep1Change('username', e.target.value)}
              required
              minLength={3}
              maxLength={30}
              autoComplete="username"
            />

            <Input
              label="Email"
              type="email"
              placeholder="you@example.com"
              value={step1.email}
              onChange={(e) => handleStep1Change('email', e.target.value)}
              required
              autoComplete="email"
            />

            <Input
              label="Phone"
              type="tel"
              placeholder="10-digit mobile number"
              value={step1.phone}
              onChange={(e) => handleStep1Change('phone', e.target.value)}
              required
              pattern="[0-9]{10}"
              maxLength={10}
              autoComplete="tel"
            />

            <Input
              label="Password"
              type="password"
              placeholder="Min 8 characters"
              value={step1.password}
              onChange={(e) => handleStep1Change('password', e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
            />

            <Input
              label="Confirm Password"
              type="password"
              placeholder="Re-enter password"
              value={step1.confirmPassword}
              onChange={(e) => handleStep1Change('confirmPassword', e.target.value)}
              required
              autoComplete="new-password"
            />

            <GlowButton type="submit" className="w-full">
              Continue
            </GlowButton>
          </motion.form>
        )}

        {step === 2 && (
          <motion.form
            key="step2"
            variants={stepVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25 }}
            onSubmit={handleSubmit}
            className="space-y-4"
          >
            <Input
              label="Display Name (optional)"
              type="text"
              placeholder="How others will see you"
              value={step2.displayName}
              onChange={(e) => handleStep2Change('displayName', e.target.value)}
              maxLength={100}
            />

            <Input
              label="Date of Birth"
              type="date"
              value={step2.dateOfBirth}
              onChange={(e) => handleStep2Change('dateOfBirth', e.target.value)}
              required
            />

            <div className="w-full">
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                State
              </label>
              <select
                value={step2.state}
                onChange={(e) => handleStep2Change('state', e.target.value)}
                required
                className="w-full px-3.5 py-2.5 min-h-[44px] bg-surface border border-surface-200 rounded-lg text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors duration-200"
              >
                <option value="" className="bg-surface text-slate-400">
                  Select your state
                </option>
                <option value="Andhra Pradesh" className="bg-surface">Andhra Pradesh</option>
                <option value="Bihar" className="bg-surface">Bihar</option>
                <option value="Chhattisgarh" className="bg-surface">Chhattisgarh</option>
                <option value="Delhi" className="bg-surface">Delhi</option>
                <option value="Goa" className="bg-surface">Goa</option>
                <option value="Gujarat" className="bg-surface">Gujarat</option>
                <option value="Haryana" className="bg-surface">Haryana</option>
                <option value="Himachal Pradesh" className="bg-surface">Himachal Pradesh</option>
                <option value="Jharkhand" className="bg-surface">Jharkhand</option>
                <option value="Karnataka" className="bg-surface">Karnataka</option>
                <option value="Kerala" className="bg-surface">Kerala</option>
                <option value="Madhya Pradesh" className="bg-surface">Madhya Pradesh</option>
                <option value="Maharashtra" className="bg-surface">Maharashtra</option>
                <option value="Punjab" className="bg-surface">Punjab</option>
                <option value="Rajasthan" className="bg-surface">Rajasthan</option>
                <option value="Tamil Nadu" className="bg-surface">Tamil Nadu</option>
                <option value="Telangana" className="bg-surface">Telangana</option>
                <option value="Uttar Pradesh" className="bg-surface">Uttar Pradesh</option>
                <option value="Uttarakhand" className="bg-surface">Uttarakhand</option>
                <option value="West Bengal" className="bg-surface">West Bengal</option>
              </select>
            </div>

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setStep(1)}
              >
                Back
              </Button>
              <GlowButton type="submit" className="flex-1" isLoading={isLoading}>
                Create Account
              </GlowButton>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="mt-6 text-center">
        <p className="text-sm text-slate-400">
          Already have an account?{' '}
          <Link
            href="/login"
            className="text-primary-400 font-semibold hover:text-primary-300 transition-colors"
          >
            Sign In
          </Link>
        </p>
      </div>
    </motion.div>
  );
}
