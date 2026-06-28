import { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { LuChefHat, LuEye, LuEyeOff } from 'react-icons/lu';
import { useAuth } from '@/context/AuthContext';
import { apiError } from '@/lib/api';
import { Button, Field, Input } from '@/components/ui';

interface LoginForm {
  username: string;
  password: string;
}

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [showPw, setShowPw] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>();

  if (user) return <Navigate to="/" replace />;

  const onSubmit = async (data: LoginForm) => {
    setError('');
    try {
      await login(data.username.trim(), data.password);
      navigate('/');
    } catch (err) {
      setError(apiError(err));
    }
  };

  return (
    <div className="grid min-h-full lg:grid-cols-2">
      {/* Brand panel — opens with the subject's world, not a generic form. */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-espresso-900 p-12 text-white lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 30%, #c2410c 0, transparent 40%), radial-gradient(circle at 80% 70%, #15803d 0, transparent 40%)',
          }}
        />
        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ember-600">
            <LuChefHat className="h-6 w-6" />
          </div>
          <span className="font-display text-xl font-bold">RIMS</span>
        </div>
        <div className="relative max-w-md">
          <h1 className="font-display text-4xl font-extrabold leading-tight">
            Run the floor and the books from one place.
          </h1>
          <p className="mt-4 text-white/60">
            Take orders, watch stock, and close the day with clean numbers — built for a small
            restaurant's daily rhythm.
          </p>
        </div>
        <div className="relative flex gap-8 text-sm text-white/50">
          <div>
            <p className="font-display text-2xl font-bold text-ember-500">POS</p>
            <p>Fast checkout</p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-basil-600">Live</p>
            <p>Stock control</p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-white">PDF</p>
            <p>Daily reports</p>
          </div>
        </div>
      </div>

      {/* Sign-in form */}
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-ember-600 text-white">
              <LuChefHat className="h-6 w-6" />
            </div>
            <h1 className="font-display text-2xl font-bold">RIMS</h1>
          </div>

          <h2 className="font-display text-2xl font-bold text-espresso-900">Sign in</h2>
          <p className="mt-1 text-sm text-espresso-900/55">Enter your staff credentials to continue.</p>

          {error && (
            <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-clay">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <Field label="Username" error={errors.username?.message}>
              <Input
                autoFocus
                autoComplete="username"
                placeholder="e.g. admin"
                {...register('username', { required: 'Username is required' })}
              />
            </Field>
            <Field label="Password" error={errors.password?.message}>
              <div className="relative">
                <Input
                  type={showPw ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  {...register('password', { required: 'Password is required' })}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-espresso-900/40 hover:text-espresso-900/70"
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw ? <LuEyeOff className="h-4 w-4" /> : <LuEye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
            <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
              Sign in
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-espresso-900/40">
            Trouble signing in? Contact your administrator.
          </p>
        </div>
      </div>
    </div>
  );
}
