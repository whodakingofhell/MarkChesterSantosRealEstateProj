'use client';

import { useState, useEffect, Suspense } from 'react';
import { signIn, getSession } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AuthPhoto } from '@/components/AuthPhoto';

function LoginForm() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [resendSuccess, setResendSuccess] = useState('');

  useEffect(() => {
    const errorParam = searchParams.get('error');
    const message = searchParams.get('message');
    const reset = searchParams.get('reset');
    const locked = searchParams.get('locked');

    if (errorParam === 'email-not-verified' || message === 'email-not-verified') {
      setError('Please verify your email before signing in. Check your inbox for the verification link.');
    } else if (errorParam === 'account-locked' || locked === 'true') {
      setError('Your account has been temporarily locked due to too many failed login attempts. Please try again in 15 minutes.');
    } else if (message === 'verified' || message === 'already-verified') {
      setSuccess('Email verified successfully! You can now sign in.');
    } else if (reset === 'success') {
      setSuccess('Password has been reset successfully! You can now sign in with your new password.');
    }
  }, [searchParams]);

  async function handleResendVerification() {
    if (!email) {
      setError('Please enter your email address first.');
      return;
    }
    setResendingEmail(true);
    setResendSuccess('');
    setError('');
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await res.json();
      if (res.ok) {
        setResendSuccess(data.message || 'Verification email sent! Check your inbox.');
      } else {
        setError(data.error || 'Failed to resend verification email.');
      }
    } catch {
      setError('Failed to resend verification email.');
    } finally {
      setResendingEmail(false);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setSuccess('');

    try {
      const checkRes = await fetch('/api/auth/check-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      if (checkRes.status === 429) {
        const limited = await checkRes.json().catch(() => ({}));
        setError(limited.error || 'Too many sign-in attempts. Please try again in 15 minutes.');
        setIsLoading(false);
        return;
      }
      const checkData = await checkRes.json();

      if (checkData.exists && !checkData.isEmailVerified) {
        setError('Please verify your email before signing in. Check your inbox for the verification link, or click "Resend verification email" below.');
        setIsLoading(false);
        return;
      }

      if (checkData.exists && checkData.isLocked) {
        setError('Your account has been temporarily locked due to too many failed login attempts. Please try again in 15 minutes.');
        setIsLoading(false);
        return;
      }

      const result = await signIn('credentials', {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
        callbackUrl: '/dashboard',
      });

      if (result?.error) {
        setError('Invalid email or password. Please try again.');
        setIsLoading(false);
        return;
      }

      // Confirm the session cookie really exists before leaving the page, so a
      // server misconfiguration shows an error instead of a silent bounce.
      const session = await getSession();
      if (!session?.user) {
        setError('We could not start your session. Please try again in a moment, and contact support if it keeps happening.');
        setIsLoading(false);
        return;
      }

      if (result?.url) {
        // Stay on the current host (preview aliases differ from the auth base URL).
        const target = new URL(result.url, window.location.origin);
        window.location.href = target.pathname.startsWith('/') && !target.pathname.startsWith('//') ? target.pathname + target.search : '/dashboard';
      } else {
        window.location.href = '/dashboard';
      }
    } catch (err: any) {
      console.error('Login error:', err);
      setError('A connection error occurred. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <main className="grid min-h-[calc(100vh-8rem)] bg-white lg:grid-cols-2 dark:bg-secondary-900">
      <AuthPhoto />
      <div className="flex items-center justify-center px-5 py-16 sm:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h1 className="text-center font-serif text-4xl font-medium text-secondary-900 dark:text-white">
            Skyland Homes
          </h1>
          <p className="mt-1 text-center text-sm text-secondary-500 dark:text-secondary-400">
            Portfolio demo. Listings are examples.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded-lg text-sm">
            {error}
            {error.includes('verify your email') && (
              <div className="mt-2">
                <button
                  onClick={handleResendVerification}
                  disabled={resendingEmail}
                  className="text-sm font-medium text-red-800 dark:text-red-200 underline hover:no-underline disabled:opacity-50"
                >
                  {resendingEmail ? 'Sending...' : 'Resend verification email'}
                </button>
              </div>
            )}
          </div>
        )}

        {success && (
          <div className="bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-300 px-4 py-3 rounded-lg text-sm">
            {success}
          </div>
        )}

        {resendSuccess && (
          <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 px-4 py-3 rounded-lg text-sm">
            {resendSuccess}
          </div>
        )}

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
                placeholder="Enter your password"
              />
            </div>

            <div className="flex items-center justify-end">
              <Link href="/auth/forgot-password" className="text-sm text-primary-700 underline underline-offset-4 hover:text-ink dark:text-primary-300">
                Forgot your password?
              </Link>
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary w-full"
            >
              {isLoading ? 'Signing in...' : 'Sign in'}
            </button>
          </div>

          <div className="text-center">
            <p className="text-sm text-secondary-600 dark:text-secondary-400">
              Don&apos;t have an account?{' '}
              <Link href="/auth/register" className="text-primary-700 underline underline-offset-4 hover:text-ink dark:text-primary-300">
                Register here
              </Link>
            </p>
          </div>
        </form>
      </div>
    </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <main className="min-h-[60vh] flex items-center justify-center bg-white dark:bg-secondary-900">
        <div className="text-secondary-500">Loading...</div>
      </main>
    }>
      <LoginForm />
    </Suspense>
  );
}
