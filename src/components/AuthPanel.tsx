import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Loader2, Lock, Mail, Check, AlertCircle } from 'lucide-react';
import { GoogleSignInButton } from './GoogleSignInButton';
import { formatAuthError } from '../utils/saas';
import {
  registerWithEmail,
  sendPasswordReset,
  signInWithEmail,
} from '../lib/firebase';

export type AuthMode = 'signin' | 'register' | 'reset';

interface AuthPanelProps {
  onGoogleSignIn: (rememberMe: boolean) => Promise<void> | void;
  onEmailAuthSuccess?: (message: string) => void;
  isGoogleLoading?: boolean;
  externalError?: string | null;
  initialMode?: AuthMode;
  compact?: boolean;
}

export function AuthPanel({
  onGoogleSignIn,
  onEmailAuthSuccess,
  isGoogleLoading = false,
  externalError = null,
  initialMode = 'signin',
  compact = false,
}: AuthPanelProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setLocalError(null);
    setSuccessNotice(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSuccessNotice(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setLocalError('Enter a valid email address to continue.');
      return;
    }

    if (mode === 'reset') {
      setSubmitting(true);
      try {
        await sendPasswordReset(trimmedEmail);
        setSuccessNotice(
          'If an account matches that email, a password recovery link has been sent. Check your inbox and spam folder.'
        );
      } catch (err) {
        setLocalError(formatAuthError(err, window.location.hostname));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'register') {
      if (displayName.trim().length < 2) {
        setLocalError('Enter your name (at least 2 characters) to create your account.');
        return;
      }
      if (password.length < 8) {
        setLocalError('Choose a password with at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setLocalError('Passwords do not match.');
        return;
      }

      setSubmitting(true);
      try {
        const res = await registerWithEmail(displayName, trimmedEmail, password, rememberMe);
        const msg = res.verificationSent
          ? 'Account created. We sent a verification link to your email — verify it to unlock private cloud sync.'
          : 'Account created. Verify your email from the workspace banner to unlock private cloud sync.';
        setSuccessNotice(msg);
        onEmailAuthSuccess?.(msg);
      } catch (err) {
        setLocalError(formatAuthError(err, window.location.hostname));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!password) {
      setLocalError('Enter your password to sign in.');
      return;
    }

    setSubmitting(true);
    try {
      await signInWithEmail(trimmedEmail, password, rememberMe);
      onEmailAuthSuccess?.('Signed in securely.');
    } catch (err) {
      setLocalError(formatAuthError(err, window.location.hostname));
    } finally {
      setSubmitting(false);
    }
  };

  const activeError = localError || externalError;

  return (
    <div className={compact ? 'space-y-4' : 'space-y-5'}>
      <div
        role="tablist"
        aria-label="Account access mode"
        className="grid grid-cols-3 rounded-xl border border-[#DCE2DC] bg-[#F7F6F1] p-1 gap-1"
      >
        {(
          [
            ['signin', 'Sign in'],
            ['register', 'Create account'],
            ['reset', 'Reset'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={mode === id}
            onClick={() => switchMode(id)}
            className={`h-8 rounded-lg text-xs font-semibold transition-colors ${
              mode === id
                ? 'bg-white text-[#172321] border border-[#DCE2DC] shadow-sm'
                : 'text-[#68736F] hover:text-[#172321]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3" noValidate>
        {mode === 'register' && (
          <label className="block text-xs font-medium text-[#364440]">
            Full name
            <input
              type="text"
              autoComplete="name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Ada Lovelace"
              className="mt-1 w-full h-10 rounded-lg border border-[#C6CFC7] bg-white px-3 text-sm text-[#172321] focus:border-[#24786A] focus:outline-none"
            />
          </label>
        )}

        <label className="block text-xs font-medium text-[#364440]">
          Email address
          <div className="relative mt-1">
            <Mail className="w-3.5 h-3.5 text-[#68736F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full h-10 rounded-lg border border-[#C6CFC7] bg-white pl-9 pr-3 text-sm text-[#172321] focus:border-[#24786A] focus:outline-none"
            />
          </div>
        </label>

        {mode !== 'reset' && (
          <label className="block text-xs font-medium text-[#364440]">
            <span className="flex items-center justify-between">
              <span>Password</span>
              {mode === 'signin' && (
                <button
                  type="button"
                  onClick={() => switchMode('reset')}
                  className="text-[11px] font-medium text-[#24786A] hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </span>
            <div className="relative mt-1">
              <Lock className="w-3.5 h-3.5 text-[#68736F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
                className="w-full h-10 rounded-lg border border-[#C6CFC7] bg-white pl-9 pr-10 text-sm text-[#172321] focus:border-[#24786A] focus:outline-none"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#68736F] hover:text-[#172321]"
              >
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </label>
        )}

        {mode === 'register' && (
          <label className="block text-xs font-medium text-[#364440]">
            Confirm password
            <input
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="mt-1 w-full h-10 rounded-lg border border-[#C6CFC7] bg-white px-3 text-sm text-[#172321] focus:border-[#24786A] focus:outline-none"
            />
          </label>
        )}

        {mode !== 'reset' && (
          <label className="flex items-center gap-2 text-xs text-[#43504C] select-none cursor-pointer pt-0.5">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="rounded border-[#C6CFC7] text-[#24786A] focus:ring-[#24786A]"
            />
            <span>Keep me signed in on this device</span>
          </label>
        )}

        {activeError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800 flex items-start gap-2">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-red-700" />
            <span>{activeError}</span>
          </div>
        )}

        {successNotice && (
          <div className="rounded-lg border border-[#B8D7CE] bg-[#EDF5F3] px-3 py-2.5 text-xs text-[#1D6257] flex items-start gap-2">
            <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{successNotice}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || isGoogleLoading}
          className="w-full h-10 rounded-xl bg-[#24786A] hover:bg-[#1C6055] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
        >
          {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          {mode === 'signin'
            ? 'Sign in with email'
            : mode === 'register'
              ? 'Create free account'
              : 'Send password recovery link'}
        </button>
      </form>

      {mode !== 'reset' && (
        <div className="space-y-3">
          <div className="relative flex items-center py-0.5">
            <div className="flex-1 border-t border-[#EAECE5]" />
            <span className="px-2.5 text-[11px] text-[#68736F]">or</span>
            <div className="flex-1 border-t border-[#EAECE5]" />
          </div>
          <GoogleSignInButton
            onClick={() => void onGoogleSignIn(rememberMe)}
            disabled={isGoogleLoading || submitting}
          />
        </div>
      )}

      <p className="text-[11px] text-[#68736F] leading-relaxed">
        Private workspace records stay isolated to your verified account. Unchecking &ldquo;Keep me signed in&rdquo; clears your session when this browser tab closes.
      </p>
    </div>
  );
}
