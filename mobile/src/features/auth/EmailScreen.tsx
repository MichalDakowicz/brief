import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, View, ScrollView, Keyboard, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../../lib/supabase';
import { colors } from '../../design/tokens';
import { authRedirect } from './useAuth';
import { Text } from '../../ui/Text';
import { Field } from '../../ui/Field';
import { Button } from '../../ui/Button';
import { Segmented } from '../../ui/Segmented';
import { Logo } from '../../ui/Logo';
import { IconButton } from '../../ui/IconButton';
import { useUI, useToastAnchor } from '../../ui/UIProvider';

export function EmailScreen({ onBack, recovery, onRecovered }: { onBack: () => void; recovery?: boolean; onRecovered: () => void }) {
  const [mode, setMode] = useState<'sign in' | 'create' | 'forgot' | 'sent'>(recovery ? 'forgot' : 'sign in');
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [show, setShow] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const [retryAt, setRetryAt] = useState(0); const [confirmation, setConfirmation] = useState(false);
  const [clock, setClock] = useState(Date.now);
  useEffect(() => { if (retryAt <= Date.now()) return; const timer = setInterval(() => setClock(Date.now()), 500); return () => clearInterval(timer); }, [retryAt]);
  const wait = Math.max(0, Math.ceil((retryAt - clock) / 1000));
  const passwordField = useRef<React.ComponentRef<typeof TextInput>>(null);
  const insets = useSafeAreaInsets();
  useToastAnchor(insets.bottom + 64); const ui = useUI();
  const submit = async () => {
    if (Date.now() < retryAt) return;
    setError(''); setBusy(true); Keyboard.dismiss();
    try {
      const address = email.trim().toLowerCase();
      if (recovery) {
        const result = await supabase.auth.updateUser({ password }); if (result.error) throw result.error; onRecovered();
      } else if (mode === 'forgot') {
        const result = await supabase.auth.resetPasswordForEmail(address, { redirectTo: authRedirect(true) }); if (result.error) throw result.error;
        ui.toast({ text: 'reset link sent' }); setMode('sent'); setConfirmation(false); setRetryAt(Date.now() + 30000);
      } else if (mode === 'create') {
        const result = await supabase.auth.signUp({ email: address, password, options: { emailRedirectTo: authRedirect() } }); if (result.error) throw result.error;
        if (!result.data.session) { setMode('sent'); setConfirmation(true); setRetryAt(Date.now() + 30000); }
      } else {
        const result = await supabase.auth.signInWithPassword({ email: address, password }); if (result.error) throw result.error;
      }
    } catch (err) { const message = err instanceof Error ? err.message : String(err); setError(message); if (/rate|too many/i.test(message)) setRetryAt(Date.now() + 60000); }
    finally { setBusy(false); }
  };
  const resend = async () => {
    if (Date.now() < retryAt) { ui.toast({ text: 'wait 30 seconds before resending' }); return; }
    setBusy(true);
    const result = confirmation ? await supabase.auth.resend({ type: 'signup', email: email.trim().toLowerCase(), options: { emailRedirectTo: authRedirect() } }) : await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: authRedirect(true) });
    setBusy(false); if (result.error) setError(result.error.message); else { setRetryAt(Date.now() + 30000); ui.toast({ text: 'link sent' }); }
  };
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  return <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.ground, paddingTop: insets.top }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
    <View style={{ minHeight: 52, justifyContent: 'center', paddingHorizontal: 24 }}><View style={{ position: 'absolute', left: 12 }}><IconButton name="back" label="back to sign in options" onPress={onBack} /></View>{!recovery && mode !== 'forgot' && mode !== 'sent' && <View style={{ alignSelf: 'center' }}><Segmented options={['sign in', 'create'] as const} value={mode} onChange={mode => { setMode(mode); setError(''); }} /></View>}</View>
    <ScrollView contentContainerStyle={{ padding: 24, gap: 10 }} keyboardShouldPersistTaps="handled">
      {(recovery || mode === 'forgot' || mode === 'sent') && <Text size={24} weight="semibold" style={{ marginBottom: 18 }}>{recovery ? 'new password' : mode === 'sent' ? 'check your inbox' : 'reset password'}</Text>}
      {mode === 'sent' && !recovery ? <><Text color={colors.secondary}>we sent a link to {email.trim().toLowerCase()}; open it on this phone</Text><Button label="open mail" tone="live" onPress={() => { void import('expo-linking').then(m => m.openURL('mailto:')).catch(() => ui.toast({ text: 'open your mail app' })); }} /><Button label={wait ? `resend in 0:${String(wait).padStart(2,'0')}` : 'resend link'} disabled={!!wait} busy={busy} onPress={() => { void resend(); }} /></> : <>
        {!recovery && <Field accessibilityLabel="email" placeholder="email" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" value={email} onChangeText={setEmail} editable={!busy} returnKeyType="next" autoFocus invalid={!!error && /email|account/i.test(error)} onSubmitEditing={() => passwordField.current?.focus()} />}
        {(recovery || mode !== 'forgot') && <View><Field ref={passwordField} invalid={!!error} accessibilityLabel={recovery || mode === 'create' ? 'new password' : 'password'} placeholder={mode === 'create' || recovery ? 'new password' : 'password'} secureTextEntry={!show} autoComplete={mode === 'create' || recovery ? 'new-password' : 'current-password'} value={password} onChangeText={setPassword} editable={!busy} onSubmitEditing={() => { void submit(); }} style={{ paddingRight: 58 }} /><View style={{ position: 'absolute', right: 5, top: 4 }}><IconButton name={show ? 'eyeOff' : 'eye'} label={show ? 'hide password' : 'show password'} onPress={() => setShow(!show)} /></View></View>}
        {(recovery || mode === 'create') && <Text size={13} color={password.length >= 8 ? colors.live : colors.muted}>8 or more characters</Text>}
        {mode === 'sign in' && <Button label="forgot?" tone="ghost" onPress={() => { setMode('forgot'); setError(''); }} />}
      </>}
      {!!error && <Text accessibilityRole="alert" color={colors.rose} size={13}>{/invalid login credentials/i.test(error) ? "that password doesn't match" : error}{mode === 'sign in' && <Text size={13} color={colors.rose} onPress={() => { setMode('forgot'); setError(''); }}> · forgot?</Text>}</Text>}
    </ScrollView>
    {(mode !== 'sent' || recovery) && <View style={{ paddingHorizontal: 24, paddingBottom: Math.max(insets.bottom, 12) }}>{busy ? <View accessibilityLabel="signing in" style={{ minHeight: 52, alignItems: 'center', justifyContent: 'center' }}><Logo size={28} waiting /></View> : <Button label={wait ? `wait 0:${String(wait).padStart(2,'0')}` : recovery ? 'save and sign in' : mode === 'create' ? 'create account' : mode === 'forgot' ? 'send link' : 'sign in'} tone="live" busy={busy} disabled={!!wait || (!recovery && !validEmail) || ((recovery || mode !== 'forgot') && password.length < (mode === 'sign in' ? 1 : 8))} onPress={() => { void submit(); }} />}</View>}
  </KeyboardAvoidingView>;
}
