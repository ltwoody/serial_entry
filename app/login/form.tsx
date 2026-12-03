'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';

type Props = { ssoUrl?: string; ssoUnavailable?: boolean; ssoError?: string };

export default function LoginForm({ ssoUrl, ssoUnavailable, ssoError }: Props) {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (res.ok) {
        router.push('/');
      } else {
        setError(data.message || 'Incorrect username or password.');
      }
    } catch {
      setError('Unable to connect. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleLogin();
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#f5f5f7] px-4">

      {/* Logo */}
      <div className="mb-8">
        <Image
          src="/shokzserial_icon.svg"
          alt="Shokz Serial"
          width={120}
          height={40}
          className="h-10 w-auto"
          priority
        />
      </div>

      {/* Card */}
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm border border-gray-200/80 px-8 py-10">

        <h1 className="text-[22px] font-semibold text-gray-900 text-center mb-1 tracking-tight">
          Sign In
        </h1>
        <p className="text-[13px] text-gray-500 text-center mb-7">
          Serial Entry System
        </p>

        {ssoError && (
          <p role="alert" className="mb-5 text-[13px] text-red-600 bg-red-50 border border-red-100 rounded-xl px-3.5 py-2.5 text-center">
            {ssoError}
          </p>
        )}

        {ssoUrl && (
          <>
            <a
              href={ssoUrl}
              className="flex items-center justify-center w-full bg-[#1d1d1f] hover:bg-black text-white text-[15px] font-medium py-2.5 rounded-xl transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            >
              Sign in with CPW SSO
            </a>
            <div className="flex items-center gap-3 my-6" aria-hidden="true">
              <span className="h-px flex-1 bg-gray-200" />
              <span className="text-[12px] text-gray-400">or use your username</span>
              <span className="h-px flex-1 bg-gray-200" />
            </div>
          </>
        )}

        {ssoUnavailable && (
          <p className="mb-5 text-[13px] text-gray-500 text-center">CPW SSO is unavailable right now.</p>
        )}

        <div className="space-y-4">
          <div>
            <label htmlFor="username" className="block text-[13px] font-medium text-gray-700 mb-1.5">
              Username
            </label>
            <input
              id="username"
              type="text"
              autoComplete="username"
              placeholder="Enter username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full px-3.5 py-2.5 text-[14px] bg-[#f5f5f7] border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition placeholder-gray-400"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-[13px] font-medium text-gray-700 mb-1.5">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full px-3.5 py-2.5 text-[14px] bg-[#f5f5f7] border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition placeholder-gray-400"
            />
          </div>
        </div>

        {error && (
          <p className="mt-4 text-[13px] text-red-500 text-center">
            {error}
          </p>
        )}

        <button
          onClick={handleLogin}
          disabled={loading}
          className="mt-6 w-full bg-[#0071e3] hover:bg-[#0077ed] active:bg-[#006bda] text-white text-[15px] font-medium py-2.5 rounded-xl transition-colors duration-150 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? 'Signing in…' : 'Sign In'}
        </button>

        <div className="mt-4 text-center">
          <Link
            href="/forgot-password"
            className="text-[13px] text-[#0071e3] hover:underline"
          >
            Forgot password?
          </Link>
        </div>
      </div>
    </div>
  );
}
