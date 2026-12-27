'use client';

import { useEffect, useState } from 'react';
import { auth } from '@/lib/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { signIn as nextAuthSignIn } from 'next-auth/react';
import { useAuth } from '@/context/AuthContext';
import DreamSyncSignInCard from '@/components/ui/dreamsync-signin';
import {
  completeRedirectSignIn,
  formatAuthError,
  signInWithSocial,
  signInWithSocialRedirect,
  type SocialProvider,
} from '@/lib/social-auth';

export default function Login() {
  const { user: activeUser, loading: authLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && activeUser) {
      router.replace('/dashboard');
    }
  }, [authLoading, activeUser, router]);

  useEffect(() => {
    let active = true;
    completeRedirectSignIn().then(({ user, error: redirectError }) => {
      if (!active) return;
      if (user) {
        router.push('/dashboard');
      } else if (redirectError) {
        setError(redirectError);
      }
    });
    return () => {
      active = false;
    };
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setInfo('');
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      router.push('/dashboard');
    } catch (err: unknown) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (providerName: SocialProvider) => {
    setLoading(true);
    setError('');
    setInfo('');
    try {
      const outcome = await signInWithSocial(providerName);
      if (outcome.status === 'redirecting') {
        setInfo(`Popup blocked — redirecting you to ${providerName === 'github' ? 'GitHub' : 'Google'} sign-in...`);
        return;
      }
      router.push('/dashboard');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        try {
          await nextAuthSignIn(providerName, { callbackUrl: '/dashboard' });
          return;
        } catch {
          // fall through
        }
      }
      setError(formatAuthError(err, providerName));
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] w-full flex items-center justify-center py-8 px-2 sm:px-4">
      <DreamSyncSignInCard
        email={email}
        password={password}
        loading={loading}
        error={error}
        info={info}
        onEmailChange={setEmail}
        onPasswordChange={setPassword}
        onSubmit={handleLogin}
        onGooglePopup={() => handleSocialLogin('google')}
        onGithubPopup={() => handleSocialLogin('github')}
        onGoogleRedirect={() => signInWithSocialRedirect('google')}
        onGithubRedirect={() => signInWithSocialRedirect('github')}
      />
    </div>
  );
}
