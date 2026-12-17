import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { loadContent, makeRemote, sessionInfo, supabase, type SessionInfo } from './supabase';
import '../styles.css';

const root = createRoot(document.getElementById('root')!);

/** Po přihlášení: stáhne obsah, na který má hráč nárok, a teprve pak spustí kodex. */
async function launch(s: SessionInfo) {
  const { ext, bestiar } = await loadContent();
  const g = globalThis as { __KODEX_EXT?: unknown[]; __KODEX_BESTIAR?: unknown[] };
  g.__KODEX_EXT = ext;
  g.__KODEX_BESTIAR = bestiar;
  const { startApp } = await import('../boot');
  startApp(root, makeRemote(s));
}

const MSG: Record<string, string> = {
  'Invalid login credentials': 'Špatný e-mail nebo heslo.',
  'User already registered': 'Tenhle e-mail už je zaregistrovaný – přihlas se.',
  'Password should be at least 8 characters.': 'Heslo musí mít aspoň 8 znaků.',
};
const czech = (m: string) => MSG[m] ?? (/password/i.test(m) ? 'Heslo musí mít aspoň 8 znaků.' : m);

function Gate() {
  const [state, setState] = useState<'loading' | 'login' | 'waiting' | 'starting'>('loading');
  const [info, setInfo] = useState<SessionInfo | null>(null);
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [nick, setNick] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const proceed = async () => {
    const s = await sessionInfo();
    setInfo(s);
    if (!s) return setState('login');
    if (!s.approved && !s.isDm) return setState('waiting');
    setState('starting');
    try {
      await launch(s);
    } catch (e) {
      setErr(`Kodex se nepodařilo načíst: ${e instanceof Error ? e.message : String(e)}`);
      setState('waiting');
    }
  };
  useEffect(() => {
    void proceed();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    const r = signup
      ? await supabase.auth.signUp({ email: email.trim(), password: pass, options: { data: { nick: nick.trim().slice(0, 60) } } })
      : await supabase.auth.signInWithPassword({ email: email.trim(), password: pass });
    setBusy(false);
    if (r.error) return setErr(czech(r.error.message));
    void proceed();
  };

  if (state === 'loading' || state === 'starting')
    return <main className="gate"><div className="panel gate-box"><p className="muted">{state === 'starting' ? 'Načítám kodex…' : 'Chvilku…'}</p></div></main>;

  if (state === 'waiting')
    return (
      <main className="gate">
        <div className="panel gate-box">
          <h1>Kodex</h1>
          {err ? <p className="play-warn">{err}</p> : (
            <>
              <p>Jsi zaregistrovaný{info?.nick ? <> jako <strong>{info.nick}</strong></> : ''}. Teď tě musí schválit DM – až to udělá, Kodex se ti otevře.</p>
              <p className="muted small">Přihlášen: {info?.email}</p>
            </>
          )}
          <div className="row-btns">
            <button className="btn btn-red" onClick={() => { setState('loading'); void proceed(); }}>Zkusit znovu</button>
            <button className="btn" onClick={async () => { await supabase.auth.signOut(); setState('login'); }}>Odhlásit</button>
          </div>
        </div>
      </main>
    );

  return (
    <main className="gate">
      <form className="panel gate-box" onSubmit={submit}>
        <h1>Kodex</h1>
        <p className="muted">Český průvodce pro Dungeons &amp; Dragons 5e – pravidla, postavy a svět kampaně.</p>
        <div className="gate-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={!signup} className={`chip chip-btn ${!signup ? 'chip-on' : ''}`} onClick={() => setSignup(false)}>Přihlásit se</button>
          <button type="button" role="tab" aria-selected={signup} className={`chip chip-btn ${signup ? 'chip-on' : ''}`} onClick={() => setSignup(true)}>Registrace</button>
        </div>
        {signup && (
          <label className="field">
            <span>Přezdívka (uvidí ji DM)</span>
            <input className="input" value={nick} maxLength={60} onChange={(e) => setNick(e.target.value)} autoComplete="nickname" />
          </label>
        )}
        <label className="field">
          <span>E-mail</span>
          <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <label className="field">
          <span>Heslo{signup ? ' (aspoň 8 znaků)' : ''}</span>
          <input className="input" type="password" required minLength={signup ? 8 : undefined} value={pass} onChange={(e) => setPass(e.target.value)} autoComplete={signup ? 'new-password' : 'current-password'} />
        </label>
        {err && <p className="play-warn" role="alert">{err}</p>}
        <button className="btn btn-red btn-block" type="submit" disabled={busy}>{busy ? 'Moment…' : signup ? 'Zaregistrovat se' : 'Přihlásit se'}</button>
        {signup && <p className="muted small">Po registraci tě musí schválit DM. Pak uvidíš celý Kodex, své postavy a poznámky.</p>}
      </form>
    </main>
  );
}

root.render(
  <StrictMode>
    <Gate />
  </StrictMode>,
);
