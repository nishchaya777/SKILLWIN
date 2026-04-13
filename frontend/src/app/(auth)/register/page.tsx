'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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

      router.push('/login?registered=true');
    } catch (err: any) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div>
      <h2 className="text-xl font-bold text-gray-900 mb-1">Create Account</h2>
      <p className="text-sm text-gray-500 mb-6">
        Step {step} of 2 - {step === 1 ? 'Account Details' : 'Personal Info'}
      </p>

      <div className="flex items-center gap-2 mb-6">
        <div className={`h-1.5 flex-1 rounded-full ${step >= 1 ? 'bg-primary' : 'bg-gray-200'}`} />
        <div className={`h-1.5 flex-1 rounded-full ${step >= 2 ? 'bg-primary' : 'bg-gray-200'}`} />
      </div>

      {error && (
        <div className="mb-4 p-3 bg-danger-50 border border-danger-100 rounded-lg">
          <p className="text-sm text-danger">{error}</p>
        </div>
      )}

      {step === 1 && (
        <form onSubmit={goToStep2} className="space-y-4">
          <Input label="Username" type="text" placeholder="Choose a username" value={step1.username} onChange={(e) => handleStep1Change('username', e.target.value)} required minLength={3} maxLength={30} autoComplete="username" />
          <Input label="Email" type="email" placeholder="you@example.com" value={step1.email} onChange={(e) => handleStep1Change('email', e.target.value)} required autoComplete="email" />
          <Input label="Phone" type="tel" placeholder="10-digit mobile number" value={step1.phone} onChange={(e) => handleStep1Change('phone', e.target.value)} required pattern="[0-9]{10}" maxLength={10} autoComplete="tel" />
          <Input label="Password" type="password" placeholder="Min 8 characters" value={step1.password} onChange={(e) => handleStep1Change('password', e.target.value)} required minLength={8} autoComplete="new-password" />
          <Input label="Confirm Password" type="password" placeholder="Re-enter password" value={step1.confirmPassword} onChange={(e) => handleStep1Change('confirmPassword', e.target.value)} required autoComplete="new-password" />
          <Button type="submit" className="w-full">Continue</Button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Display Name (optional)" type="text" placeholder="How others will see you" value={step2.displayName} onChange={(e) => handleStep2Change('displayName', e.target.value)} maxLength={100} />
          <Input label="Date of Birth" type="date" value={step2.dateOfBirth} onChange={(e) => handleStep2Change('dateOfBirth', e.target.value)} required />
          <div className="w-full">
            <label className="block text-sm font-medium text-gray-700 mb-1.5">State</label>
            <select value={step2.state} onChange={(e) => handleStep2Change('state', e.target.value)} required className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary">
              <option value="">Select your state</option>
              <option value="Andhra Pradesh">Andhra Pradesh</option>
              <option value="Bihar">Bihar</option>
              <option value="Chhattisgarh">Chhattisgarh</option>
              <option value="Delhi">Delhi</option>
              <option value="Goa">Goa</option>
              <option value="Gujarat">Gujarat</option>
              <option value="Haryana">Haryana</option>
              <option value="Himachal Pradesh">Himachal Pradesh</option>
              <option value="Jharkhand">Jharkhand</option>
              <option value="Karnataka">Karnataka</option>
              <option value="Kerala">Kerala</option>
              <option value="Madhya Pradesh">Madhya Pradesh</option>
              <option value="Maharashtra">Maharashtra</option>
              <option value="Punjab">Punjab</option>
              <option value="Rajasthan">Rajasthan</option>
              <option value="Tamil Nadu">Tamil Nadu</option>
              <option value="Telangana">Telangana</option>
              <option value="Uttar Pradesh">Uttar Pradesh</option>
              <option value="Uttarakhand">Uttarakhand</option>
              <option value="West Bengal">West Bengal</option>
            </select>
          </div>
          <div className="flex gap-3">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setStep(1)}>Back</Button>
            <Button type="submit" className="flex-1" isLoading={isLoading}>Create Account</Button>
          </div>
        </form>
      )}

      <div className="mt-6 text-center">
        <p className="text-sm text-gray-500">
          Already have an account?{' '}
          <Link href="/login" className="text-primary font-semibold hover:underline">Sign In</Link>
        </p>
      </div>
    </div>
  );
}
