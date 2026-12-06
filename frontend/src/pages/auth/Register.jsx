import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, KeyRound, UserPlus } from 'lucide-react';
import AuthLayout from '../../components/layout/AuthLayout';
import Button from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ROLES } from '../../lib/constants';

export default function Register() {
  const { register: registerUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: 'onBlur',
    defaultValues: { role: 'customer', name: '', email: '', password: '', inviteCode: '' },
  });

  const selectedRole = watch('role');

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const user = await registerUser({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
        role: values.role,
        ...(values.role === 'admin' && { inviteCode: values.inviteCode.trim() }),
      });
      toast.success(`Account created as ${user?.role || values.role}`);
      navigate(user?.role === 'provider' ? '/provider/onboarding' : '/dashboard', { replace: true });
    } catch (err) {
      const fieldError = err.details?.[0]?.message;
      setServerError(fieldError ? `${fieldError}. ${err.message}` : err.message || 'Registration failed');
    }
  };

  return (
    <AuthLayout
      title="Create your Sahulat account"
      subtitle="Join as a customer, service provider or admin."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && (
          <div
            role="alert"
            aria-live="polite"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700"
          >
            {serverError}
          </div>
        )}

        <fieldset>
          <legend className="mb-2 text-xs font-semibold text-slate-700">
            Account type <span className="text-rose-500">*</span>
          </legend>
          <div className="grid grid-cols-3 gap-2">
            {ROLES.map((item) => {
              const active = selectedRole === item.value;
              return (
                <label
                  key={item.value}
                  htmlFor={`role-${item.value}`}
                  className={`cursor-pointer rounded-lg border p-2.5 text-center transition ${
                    active
                      ? 'border-brand-600 bg-brand-50 text-brand-700 ring-2 ring-brand-500/20'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <input
                    id={`role-${item.value}`}
                    type="radio"
                    value={item.value}
                    className="sr-only"
                    {...register('role', { required: true })}
                  />
                  <span className="block text-xs font-bold">{item.label}</span>
                </label>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {ROLES.find((item) => item.value === selectedRole)?.description}
          </p>
        </fieldset>

        <div>
          <label htmlFor="name" className="mb-1.5 block text-xs font-semibold text-slate-700">
            Full name <span className="text-rose-500">*</span>
          </label>
          <input
            id="name"
            type="text"
            autoComplete="name"
            placeholder="Ayesha Khan"
            aria-invalid={errors.name ? 'true' : 'false'}
            className={`input-base ${errors.name ? 'border-rose-400' : ''}`}
            {...register('name', {
              required: 'Full name is required',
              minLength: { value: 2, message: 'Name must be at least 2 characters' },
              maxLength: { value: 60, message: 'Name must be under 60 characters' },
            })}
          />
          {errors.name && <p className="mt-1 text-xs font-medium text-rose-600">{errors.name.message}</p>}
        </div>

        <div>
          <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-slate-700">
            Email <span className="text-rose-500">*</span>
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="ayesha@sahulat.pk"
            aria-invalid={errors.email ? 'true' : 'false'}
            className={`input-base ${errors.email ? 'border-rose-400' : ''}`}
            {...register('email', {
              required: 'Email is required',
              pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email address' },
            })}
          />
          {errors.email && <p className="mt-1 text-xs font-medium text-rose-600">{errors.email.message}</p>}
        </div>

        {selectedRole === 'admin' && (
          <div className="rounded-lg border border-violet-200 bg-violet-50/70 p-3">
            <label
              htmlFor="inviteCode"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-violet-900"
            >
              <KeyRound className="h-3.5 w-3.5 text-violet-600" />
              Admin invite code <span className="text-rose-500">*</span>
            </label>
            <input
              id="inviteCode"
              type="text"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Enter the invite code"
              aria-invalid={errors.inviteCode ? 'true' : 'false'}
              className={`input-base ${errors.inviteCode ? 'border-rose-400' : ''}`}
              {...register('inviteCode', {
                required: selectedRole === 'admin' ? 'Ask an organiser for the admin invite code' : false,
              })}
            />
            {errors.inviteCode && (
              <p className="mt-1 text-xs font-medium text-rose-600">{errors.inviteCode.message}</p>
            )}
          </div>
        )}

        <div>
          <label htmlFor="password" className="mb-1.5 block text-xs font-semibold text-slate-700">
            Password <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="At least 6 characters"
              aria-invalid={errors.password ? 'true' : 'false'}
              className={`input-base pr-11 ${errors.password ? 'border-rose-400' : ''}`}
              {...register('password', {
                required: 'Password is required',
                minLength: { value: 6, message: 'Password must be at least 6 characters' },
                validate: (value) =>
                  new TextEncoder().encode(value).length <= 72 || 'Password is too long',
              })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-3 top-2.5 rounded p-1 text-slate-400 hover:text-slate-600"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.password.message}</p>
          )}
        </div>

        <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
          {!isSubmitting && <UserPlus className="h-4 w-4" />}
          {isSubmitting ? 'Creating account...' : 'Create account'}
        </Button>

        <p className="text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
