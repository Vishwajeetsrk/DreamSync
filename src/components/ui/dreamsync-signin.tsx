'use client';

import React, { useRef, useEffect, useState } from 'react';
import { Eye, EyeOff, ArrowRight, AlertCircle, Loader2, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { cn } from '@/lib/utils';

type RoutePoint = { x: number; y: number; delay: number };

function DotMap() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !canvas.parentElement) return;
    const resizeObserver = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      setDimensions({ width, height });
      canvas.width = width;
      canvas.height = height;
    });
    resizeObserver.observe(canvas.parentElement);
    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    if (!dimensions.width || !dimensions.height) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const routes: { start: RoutePoint; end: RoutePoint; color: string }[] = [
      { start: { x: 80, y: 150, delay: 0 }, end: { x: 210, y: 90, delay: 2 }, color: '#2563eb' },
      { start: { x: 210, y: 90, delay: 1.5 }, end: { x: 310, y: 170, delay: 3.5 }, color: '#10b981' },
      { start: { x: 60, y: 60, delay: 1 }, end: { x: 180, y: 240, delay: 3 }, color: '#2563eb' },
      { start: { x: 300, y: 80, delay: 0.5 }, end: { x: 180, y: 240, delay: 2.5 }, color: '#2563eb' },
    ];

    const dots: { x: number; y: number; r: number; o: number }[] = [];
    const gap = 14;
    for (let x = 0; x < dimensions.width; x += gap) {
      for (let y = 0; y < dimensions.height; y += gap) {
        const inShape =
          (x < dimensions.width * 0.25 && x > dimensions.width * 0.05 && y < dimensions.height * 0.4 && y > dimensions.height * 0.1) ||
          (x < dimensions.width * 0.25 && x > dimensions.width * 0.15 && y < dimensions.height * 0.8 && y > dimensions.height * 0.4) ||
          (x < dimensions.width * 0.48 && x > dimensions.width * 0.3 && y < dimensions.height * 0.35 && y > dimensions.height * 0.15) ||
          (x < dimensions.width * 0.52 && x > dimensions.width * 0.35 && y < dimensions.height * 0.65 && y > dimensions.height * 0.35) ||
          (x < dimensions.width * 0.82 && x > dimensions.width * 0.45 && y < dimensions.height * 0.55 && y > dimensions.height * 0.1) ||
          (x < dimensions.width * 0.88 && x > dimensions.width * 0.68 && y < dimensions.height * 0.82 && y > dimensions.height * 0.62);
        if (inShape && Math.random() > 0.28) {
          dots.push({ x, y, r: 1.2, o: Math.random() * 0.45 + 0.18 });
        }
      }
    }

    let rafId = 0;
    let startTime = Date.now();

    const animate = () => {
      ctx.clearRect(0, 0, dimensions.width, dimensions.height);
      for (const dot of dots) {
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(37, 99, 235, ${dot.o})`;
        ctx.fill();
      }
      const nowSec = (Date.now() - startTime) / 1000;
      for (const route of routes) {
        const elapsed = nowSec - route.start.delay;
        if (elapsed <= 0) continue;
        const p = Math.min(elapsed / 3, 1);
        const x = route.start.x + (route.end.x - route.start.x) * p;
        const y = route.start.y + (route.end.y - route.start.y) * p;

        ctx.beginPath();
        ctx.moveTo(route.start.x, route.start.y);
        ctx.lineTo(x, y);
        ctx.strokeStyle = route.color;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(route.start.x, route.start.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = route.color;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#3b82f6';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x, y, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(59, 130, 246, 0.35)';
        ctx.fill();
      }
      if (nowSec > 14) startTime = Date.now();
      rafId = requestAnimationFrame(animate);
    };

    animate();
    return () => cancelAnimationFrame(rafId);
  }, [dimensions]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}

export interface DreamSyncSignInProps {
  email: string;
  password: string;
  loading: boolean;
  error: string;
  info: string;
  onEmailChange: (v: string) => void;
  onPasswordChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onGooglePopup: () => void;
  onGithubPopup: () => void;
  onGoogleRedirect: () => void;
  onGithubRedirect: () => void;
}

export function DreamSyncSignInCard({
  email,
  password,
  loading,
  error,
  info,
  onEmailChange,
  onPasswordChange,
  onSubmit,
  onGooglePopup,
  onGithubPopup,
  onGoogleRedirect,
  onGithubRedirect,
}: DreamSyncSignInProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className="w-full max-w-4xl overflow-hidden rounded-3xl flex flex-col md:flex-row bg-white border border-[var(--border)] shadow-xl shadow-stone-200/60"
    >
      {/* Left Side — Animated Career Map */}
      <div className="hidden md:block w-1/2 min-h-[580px] relative overflow-hidden border-r border-stone-100">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-sky-50 to-indigo-100">
          <DotMap />
          <div className="absolute inset-0 flex flex-col items-center justify-center p-10 text-center z-10">
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="mb-6 rounded-2xl bg-white/90 px-5 py-3 shadow-md border border-white"
            >
              <Image
                src="/logo/DreamSync-logo-original.png"
                alt="DreamSync Logo"
                width={150}
                height={38}
                className="object-contain"
                priority
              />
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
              className="text-3xl font-extrabold mb-3 text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600"
            >
              Your Career, Synced
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45 }}
              className="text-sm text-stone-600 max-w-xs leading-relaxed font-medium"
            >
              Sign in to access AI career roadmaps, ATS resume checks, portfolios, and calm wellbeing support.
            </motion.p>
            <div className="mt-8 inline-flex items-center gap-2 rounded-full bg-white/80 border border-blue-100 px-3.5 py-1.5 text-[11px] font-bold text-blue-700">
              <ShieldCheck className="h-3.5 w-3.5" /> Private &amp; DPDP Compliant
            </div>
          </div>
        </div>
      </div>

      {/* Right Side — Sign In Form */}
      <div className="w-full md:w-1/2 p-7 sm:p-10 flex flex-col justify-center bg-white">
        <div className="md:hidden mb-6 flex justify-center">
          <Link href="/">
            <Image src="/logo/DreamSync-logo-original.png" alt="DreamSync Logo" width={145} height={36} className="object-contain" priority />
          </Link>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 mb-1">Welcome back</h1>
        <p className="text-sm text-stone-500 mb-6">Sign in to continue your DreamSync journey</p>

        {info && (
          <div className="mb-4 p-3.5 bg-blue-50 border border-blue-100 rounded-xl text-blue-700 text-xs font-semibold flex items-center gap-2.5">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            <p>{info}</p>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3.5 bg-rose-50 border border-rose-100 rounded-xl text-rose-600 text-xs font-bold flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <p>{error}</p>
              {error.includes('sign up') && (
                <Link href="/signup" className="inline-block underline font-extrabold">
                  Create your account →
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Google & GitHub Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
          <button
            type="button"
            disabled={loading}
            onClick={onGooglePopup}
            className="w-full flex items-center justify-center gap-2.5 bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 text-sm font-bold text-stone-700 hover:bg-blue-50 hover:border-blue-200 active:scale-[0.98] transition disabled:opacity-50 min-h-[46px]"
          >
            <svg className="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Google
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onGithubPopup}
            className="w-full flex items-center justify-center gap-2.5 bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 text-sm font-bold text-stone-800 hover:bg-stone-100 hover:border-stone-300 active:scale-[0.98] transition disabled:opacity-50 min-h-[46px]"
          >
            <svg className="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
            </svg>
            GitHub
          </button>
        </div>

        <p className="text-center text-[11px] text-stone-400 mb-4">
          Popup blocked?{' '}
          <button type="button" onClick={onGoogleRedirect} disabled={loading} className="font-bold text-blue-600 hover:underline">
            Google Redirect
          </button>
          {' · '}
          <button type="button" onClick={onGithubRedirect} disabled={loading} className="font-bold text-stone-700 hover:underline">
            GitHub Redirect
          </button>
        </p>

        <div className="relative my-4">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-stone-200" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="px-3 bg-white text-stone-400 font-semibold uppercase tracking-wider">or email</span>
          </div>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-bold text-stone-600 mb-1.5">
              Email <span className="text-blue-600">*</span>
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              placeholder="arjun@example.com"
              required
              className="input-field !py-2.5 text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="block text-xs font-bold text-stone-600">
                Password <span className="text-blue-600">*</span>
              </label>
              <Link href="/forgot-password" className="text-xs font-bold text-blue-600 hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => onPasswordChange(e.target.value)}
                placeholder="••••••••"
                required
                className="input-field !py-2.5 !pr-11 text-sm"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-stone-400 hover:text-stone-700"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <motion.div
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            onHoverStart={() => setIsHovered(true)}
            onHoverEnd={() => setIsHovered(false)}
            className="pt-1"
          >
            <button
              type="submit"
              disabled={loading}
              className={cn(
                'w-full relative overflow-hidden inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-3 text-sm transition-all disabled:opacity-50 min-h-[46px]',
                isHovered && 'shadow-lg shadow-blue-200'
              )}
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  <span>Sign in</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
              {isHovered && !loading && (
                <motion.span
                  initial={{ left: '-100%' }}
                  animate={{ left: '100%' }}
                  transition={{ duration: 0.9, ease: 'easeInOut' }}
                  className="absolute top-0 bottom-0 left-0 w-20 bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none"
                  style={{ filter: 'blur(8px)' }}
                />
              )}
            </button>
          </motion.div>
        </form>

        <p className="text-center text-xs text-stone-500 mt-6">
          New to DreamSync?{' '}
          <Link href="/signup" className="font-extrabold text-blue-600 hover:underline">
            Create your account
          </Link>
        </p>
      </div>
    </motion.div>
  );
}

export default DreamSyncSignInCard;
