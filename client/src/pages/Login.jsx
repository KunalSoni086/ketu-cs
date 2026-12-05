import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../services/api.js';

import logo from '../assets/dark-logo.png';

export default function Login() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) return <Navigate to="/billing" replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await login(email.trim(), password);
      navigate('/billing', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    // <div className="grid min-h-screen lg:grid-cols-2">
    <div className="grid min-h-[100dvh] lg:grid-cols-2 overflow-hidden">
      <div className="hidden flex-col justify-between bg-velvet-deep p-12 text-cream lg:flex">
        {/* <div className="font-display text-3xl font-semibold tracking-wide text-gold">KETU CAFE</div> */}
        <div>
          <img
            src={logo}
            alt="KETU CAFE"
            className="h-16 w-auto object-contain"
          />
        </div>
        <div>
          <p className="max-w-md font-display text-4xl font-medium leading-tight">Every order, billed and recorded in a few taps.</p>
          <p className="mt-4 max-w-sm text-sm text-cream/70">Pick items, confirm the bill, print the receipt.</p>
        </div>
        <div className="text-xs text-cream/50">Admin access only</div>
      </div>

      <div className="flex items-center justify-center p-6">
        <form onSubmit={handleSubmit} className="card w-full max-w-md animate-slideUp p-8" noValidate>
          {/* <div className="mb-6 font-display text-2xl font-semibold text-velvet lg:hidden">KETU CAFE</div> */}
          <div className="mb-6 flex justify-center lg:hidden">
            <img
              src={logo}
              alt="KETU CAFE"
              className="h-14 w-auto object-contain"
            />
          </div>
          <h1 className="font-display text-3xl font-semibold text-velvet">Sign in</h1>
          <p className="mt-1 text-sm text-ink/60">Use your admin account to open the billing desk.</p>

          <label className="mt-6 block text-sm font-medium" htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="username" className="input mt-1.5" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />

          <label className="mt-4 block text-sm font-medium" htmlFor="password">Password</label>
          <div className="relative mt-1.5">
            <input id="password" type={show ? 'text' : 'password'} autoComplete="current-password" className="input pr-11" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink/50 hover:text-velvet" aria-label={show ? 'Hide password' : 'Show password'}>
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200">{error}</p>}

          <button type="submit" disabled={submitting} className="btn-primary mt-6 w-full py-3">
            {submitting ? <><Loader2 size={16} className="animate-spin" /> Signing in…</> : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}
