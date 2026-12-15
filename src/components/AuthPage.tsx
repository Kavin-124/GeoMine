import React, { useRef, useState } from 'react';
import { Eye, EyeOff, Pickaxe } from 'lucide-react';

export interface RegistrationDetails {
  name: string;
  organization: string;
  requestedRole: string;
  email: string;
  password: string;
}

interface AuthPageProps {
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (details: RegistrationDetails) => Promise<void>;
}

const requestedRoles = ['Mining Officer', 'Geologist', 'Data Analyst', 'Report Reviewer'];

export const AuthPage: React.FC<AuthPageProps> = ({ onLogin, onRegister }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  const isRegistering = mode === 'register';

  const switchMode = (nextMode: 'login' | 'register') => {
    formRef.current?.reset();
    setMode(nextMode);
    setShowPassword(false);
    setStatus('');
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get('email') || '').trim();
    const password = String(formData.get('password') || '');

    if (isRegistering) {
      const name = String(formData.get('name') || '').trim();
      const organization = String(formData.get('organization') || '').trim();
      const requestedRole = String(formData.get('requestedRole') || requestedRoles[0]);
      const confirmation = String(formData.get('confirmation') || '');

      if (password !== confirmation) {
        setStatus('Passwords do not match.');
        return;
      }

      setIsSubmitting(true);
      setStatus('');
      try {
        await onRegister({ name, organization, requestedRole, email, password });
      } catch (error) {
        setStatus(error instanceof Error ? error.message : 'Registration failed. Please try again.');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    setIsSubmitting(true);
    setStatus('');
    try {
      await onLogin(email, password);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Login failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="auth-screen">
      <div className="auth-layout">
        <section className="auth-hero" aria-label="GeoMine introduction">
          <a className="auth-brand" href="/" aria-label="GeoMine home">
            <Pickaxe aria-hidden="true" />
            <span>Geo<b>Mine</b></span>
          </a>
          <p className="auth-eyebrow">GEOLOGICAL &amp; MINING INTELLIGENCE PLATFORM</p>
          <div className="auth-intro">
            <h1>From geological data to <em>smarter mining decisions.</em></h1>
            <p>AI-powered analysis of geological records, production data and mining reports.</p>
            <div className="auth-features">
              <span>▤ Document Intelligence</span>
              <span>▥ Mining Analytics</span>
              <span>◇ Automated Reporting</span>
            </div>
          </div>
        </section>

        <section className="auth-panel" aria-label="Account access">
          <nav className="auth-tabs" aria-label="Authentication mode">
            <button type="button" aria-pressed={!isRegistering} onClick={() => switchMode('login')}>
              Log In
            </button>
            <button type="button" aria-pressed={isRegistering} onClick={() => switchMode('register')}>
              Register
            </button>
          </nav>

          <h2>{isRegistering ? 'Create your account' : 'Welcome Back'}</h2>
          <p className="auth-subtitle">
            {isRegistering ? 'Request access to GeoMine.' : 'Sign in to your GeoMine account.'}
          </p>

          <form ref={formRef} onSubmit={handleSubmit}>
            {isRegistering && (
              <>
                <label htmlFor="auth-name">Full name</label>
                <input id="auth-name" name="name" autoComplete="name" required maxLength={255} placeholder="Enter your name" />

                <label htmlFor="auth-organization">Organization</label>
                <input id="auth-organization" name="organization" autoComplete="organization" required maxLength={255} placeholder="Enter organization" />

                <label htmlFor="auth-role">Requested role</label>
                <select id="auth-role" name="requestedRole" defaultValue={requestedRoles[0]}>
                  {requestedRoles.map(role => <option key={role}>{role}</option>)}
                </select>
                <p className="auth-note">New accounts start with viewer access until an administrator approves elevated permissions.</p>
              </>
            )}

            <label htmlFor="auth-email">Email address</label>
            <input id="auth-email" name="email" type="email" autoComplete="email" required maxLength={255} placeholder="Enter your email" />

            <label htmlFor="auth-password">Password</label>
            <div className="auth-password">
              <input
                id="auth-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={isRegistering ? 'new-password' : 'current-password'}
                required
                minLength={isRegistering ? 8 : 1}
                maxLength={72}
                placeholder="Enter your password"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                onClick={() => setShowPassword(visible => !visible)}
              >
                {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
              </button>
            </div>

            {isRegistering ? (
              <>
                <label htmlFor="auth-confirmation">Confirm password</label>
                <input
                  id="auth-confirmation"
                  name="confirmation"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={72}
                  placeholder="Re-enter your password"
                />
              </>
            ) : (
              <div className="auth-extras">
                <span>Use your registered email and password.</span>
                <button className="auth-link" type="button" onClick={() => setStatus('Password recovery is not configured yet.')}>
                  Forgot password?
                </button>
              </div>
            )}

            <button className="auth-primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Please wait…' : isRegistering ? 'Create account →' : 'Log In →'}
            </button>
            <p className="auth-status" role="status" aria-live="polite">{status}</p>
          </form>

          {!isRegistering && (
            <div className="auth-social">
              <div className="auth-separator">or</div>
              <button type="button" onClick={() => setStatus('Google sign-in requires OAuth configuration.')}>Continue with Google</button>
              <button type="button" onClick={() => setStatus('Microsoft sign-in requires OAuth configuration.')}>Continue with Microsoft</button>
            </div>
          )}

          <p className="auth-bottom">
            {isRegistering ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button className="auth-link" type="button" onClick={() => switchMode(isRegistering ? 'login' : 'register')}>
              {isRegistering ? 'Log in here' : 'Register here'}
            </button>
          </p>
          <small className="auth-disclaimer">Your password is hashed before it is stored.</small>
        </section>
      </div>
    </main>
  );
};
