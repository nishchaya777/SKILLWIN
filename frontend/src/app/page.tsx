'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    try {
      const stored = localStorage.getItem('skillwin-auth');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.state?.isAuthenticated && parsed?.state?.accessToken) {
          router.replace('/dashboard');
          return;
        }
      }
    } catch {}
    router.replace('/login');
  }, [router]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
    </div>
  );
}
