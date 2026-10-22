import { useEffect, useState } from 'react';
import { supabase, configured } from '../lib/supabase';
import { EntryLogo } from './EntryLogo';
import { Icon } from '../ui/Icon';
import { Button } from '../ui/Button';
import { useUI } from '../ui/UI';
import { readLocal, writeLocal } from '../lib/storage';
export function Login() {
  const ui = useUI(),
    [step, setStep] = useState<'start' | 'email' | 'create' | 'reset' | 'phone' | 'recover'>(
      location.pathname === '/reset' ? 'recover' : 'start',
    ),
    [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [waiting, setWaiting] = useState(''),
    [skipped, setSkipped] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const last = readLocal<string>('brief-web:last-provider', '');
  useEffect(() => {
    const id = setTimeout(() => setSkipped(true), 6500);
    const skip = () => setSkipped(true);
    addEventListener('keydown', skip, { once: true });
    return () => {
      clearTimeout(id);
      removeEventListener('keydown', skip);
    };
  }, []);
  const oauth = async (provider: 'google' | 'github') => {
    if (!configured) {
      setError('add the Brief public URL and key to .env');
      return;
    }
    setError('');
    const popup = window.open('about:blank', 'brief-' + provider, 'width=460,height=620');
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: location.origin + '/auth/callback', skipBrowserRedirect: true },
      });
      if (error) throw error;
      writeLocal('brief-web:last-provider', provider);
      if (data.url) {
        if (popup) {
          popup.location.href = data.url;
          setWaiting('finish in the ' + provider + ' window');
          const timer = setInterval(() => {
            if (popup.closed) {
              setWaiting('');
              clearInterval(timer);
            }
          }, 500);
        } else location.assign(data.url);
      }
    } catch (e) {
      popup?.close();
      setError(e instanceof Error ? e.message : String(e));
    }
  };
  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const address = email.trim().toLowerCase();
      if (step === 'reset') {
        const r = await supabase.auth.resetPasswordForEmail(address, { redirectTo: location.origin + '/reset' });
        if (r.error) throw r.error;
        ui.toast('if this email has an account, a reset link is on its way');
        setStep('email');
      } else if (step === 'recover') {
        const r = await supabase.auth.updateUser({ password });
        if (r.error) throw r.error;
        ui.toast('password changed');
        location.assign('/dump');
      } else if (step === 'create') {
        const r = await supabase.auth.signUp({
          email: address,
          password,
          options: { emailRedirectTo: location.origin + '/auth/callback' },
        });
        if (r.error) throw r.error;
        ui.toast('check your email to continue');
      } else {
        const r = await supabase.auth.signInWithPassword({ email: address, password });
        if (r.error) throw r.error;
        writeLocal('brief-web:last-provider', 'email');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className={'login ' + (!skipped ? 'entering' : '')} onClick={() => !skipped && setSkipped(true)}>
      <div className="login-column">
        <EntryLogo skipped={skipped} />
        <p className="tagline">catch it, brief it, ship it.</p>
        <div className="login-options">
          {step === 'start' ? (
            <>
              {(['google', 'github'] as const).map((provider) => (
                <Button
                  key={provider}
                  tone={provider === 'google' ? 'normal' : 'ghost'}
                  onClick={() => void oauth(provider)}
                >
                  {provider}
                  {last === provider && <small>last used</small>}
                </Button>
              ))}
              <Button onClick={() => setStep('email')}>email {last === 'email' && <small>last used</small>}</Button>
              <Button tone="ghost" onClick={() => setStep('phone')}>
                sign in with your phone
              </Button>
              <p className="legal">
                continuing means you accept the{' '}
                <a
                  href="/terms"
                  onClick={(e) => {
                    e.preventDefault();
                    ui.toast('terms are not published yet');
                  }}
                >
                  terms
                </a>{' '}
                and{' '}
                <a
                  href="/privacy"
                  onClick={(e) => {
                    e.preventDefault();
                    ui.toast('privacy policy is not published yet');
                  }}
                >
                  privacy
                </a>
              </p>
            </>
          ) : (
            <>
              <Button
                tone="ghost"
                onClick={() => {
                  setStep('start');
                  setError('');
                }}
                icon="back"
              >
                back
              </Button>
              {step === 'phone' ? (
                <div className="phone-login">
                  <Icon name="desk" size={48} />
                  <h2>sign in with your phone</h2>
                  <p className="secondary">sign in a device from settings → devices and pairing on your phone.</p>
                  <p className="mono muted">web login codes need the Brief device-login service.</p>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void submit();
                  }}
                >
                  <h2>
                    {step === 'create'
                      ? 'create an account'
                      : step === 'reset'
                        ? 'reset your password'
                        : step === 'recover'
                          ? 'a new password'
                          : 'email'}
                  </h2>
                  {step !== 'recover' && (
                    <label className="field-label">
                      email
                      <input
                        type="email"
                        autoComplete="email"
                        autoFocus
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </label>
                  )}
                  {step !== 'reset' && (
                    <label className="field-label">
                      password
                      <input
                        type="password"
                        minLength={step === 'create' || step === 'recover' ? 8 : undefined}
                        autoComplete={step === 'create' || step === 'recover' ? 'new-password' : 'current-password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                    </label>
                  )}
                  <Button tone="live" type="submit" disabled={busy || !configured}>
                    {busy
                      ? 'one moment…'
                      : step === 'create'
                        ? 'create account'
                        : step === 'reset'
                          ? 'send reset link'
                          : step === 'recover'
                            ? 'save password'
                            : 'sign in'}
                  </Button>
                  {step === 'email' && (
                    <div className="row spread">
                      <Button tone="ghost" onClick={() => setStep('create')}>
                        create account
                      </Button>
                      <Button tone="ghost" onClick={() => setStep('reset')}>
                        forgot password?
                      </Button>
                    </div>
                  )}
                </form>
              )}
            </>
          )}
          {!!waiting && (
            <p role="status" className="mono muted">
              {waiting}
            </p>
          )}
          {!!error && (
            <p role="alert" className="rose">
              {error}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
