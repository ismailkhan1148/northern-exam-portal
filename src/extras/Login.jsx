import React, { useEffect, useRef, useState } from 'react';
import { User, Lock, Mail, CheckCircle, AlertTriangle, ArrowLeft, KeyRound, ChevronDown, ShieldCheck, Eye, EyeOff, Building2 } from 'lucide-react';
import loginBg from '../assets/login-bg.webp';
import logo from '../assets/logo.webp';

const FAST = typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.MODE === 'test';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, FAST ? 0 : ms));
const reducedMotion = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const PHRASES = [
  'Manage, schedule, and organize academic examinations',
  'Generate the whole datesheet with one click',
  'Plan seating and invigilation without clashes',
  'Publish results with a clear audit trail'
];

const FLOW = [
  ['Controller', 'sets the examination term'],
  ['Deputy Controller', 'generates the datesheet in one click'],
  ['HODs', 'review and approve their papers'],
  ['Controller', 'publishes the datesheet'],
  ['Deputy Controller', 'plans and publishes seating'],
  ['Exam days', 'attendance and cheating cases'],
  ['Controller', 'decides major cases, publishes results']
];

function useTypewriter() {
  const [text, setText] = useState(FAST ? PHRASES[0] : '');
  useEffect(() => {
    if (FAST || reducedMotion()) {
      setText(PHRASES[0]);
      return undefined;
    }
    let phrase = 0;
    let pos = 0;
    let dir = 1;
    let timer;
    const tick = () => {
      const current = PHRASES[phrase];
      pos += dir;
      setText(current.slice(0, pos));
      let delay = dir === 1 ? 42 : 20;
      if (dir === 1 && pos === current.length) {
        dir = -1;
        delay = 1900;
      } else if (dir === -1 && pos === 0) {
        dir = 1;
        phrase = (phrase + 1) % PHRASES.length;
        delay = 380;
      }
      timer = setTimeout(tick, delay);
    };
    timer = setTimeout(tick, 700);
    return () => clearTimeout(timer);
  }, []);
  return text;
}

// Lives in its own component so the typing ticks never re-render the form around it
function Typewriter() {
  const typed = useTypewriter();
  return (
    <p className="auth-type" aria-label={PHRASES[0]}>
      <span>{typed}</span><i className="auth-caret" aria-hidden="true" />
    </p>
  );
}

const strengthOf = (pw) => {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  return score;
};
const STRENGTH_LABEL = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
const passwordOk = (pw) => pw.length >= 8 && /[A-Za-z]/.test(pw) && /\d/.test(pw);
const emailOk = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

function Strength({ value }) {
  const score = value ? strengthOf(value) : 0;
  return (
    <div className="auth-strength" aria-live="polite">
      <div className="auth-strength-bars" data-score={score}>
        {[0, 1, 2, 3].map((i) => <i key={i} className={i < score ? 'on' : ''} />)}
      </div>
      <span>{value ? STRENGTH_LABEL[score] : 'Use 8+ characters with letters and numbers'}</span>
    </div>
  );
}

function Field({ icon: Icon, label, children, trailing }) {
  return (
    <label className="auth-field">
      <span className="sr-only">{label}</span>
      <Icon size={17} aria-hidden="true" />
      {children}
      {trailing}
    </label>
  );
}

function ErrorLine({ message }) {
  if (!message) return null;
  return (
    <p className="auth-error" role="alert">
      <AlertTriangle size={15} aria-hidden="true" /> {message}
    </p>
  );
}

function BigCheck() {
  return (
    <span className="auth-check-big" aria-hidden="true">
      <svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="23" /><path d="M15 27l8 8 14-16" /></svg>
    </span>
  );
}

export default function Login({ facts, demoLogins, departments, onAuthenticate, onLogin, onSignUp, onForgot, onChangePassword }) {
  const firstRef = useRef(null);
  const [mode, setMode] = useState('login'); // login | signup | signup-done | forgot | forgot-sent | change | success
  const [email, setEmail] = useState(() => {
    try { return window.localStorage.getItem('nu-remember-email') || ''; } catch (error) { return ''; }
  });
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(() => {
    try { return Boolean(window.localStorage.getItem('nu-remember-email')); } catch (error) { return false; }
  });
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [shaking, setShaking] = useState(false);
  const [welcome, setWelcome] = useState('');
  const [leaving, setLeaving] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [ssoNote, setSsoNote] = useState(false);
  const [flash, setFlash] = useState(0);
  const [pendingAccount, setPendingAccount] = useState(null);
  const [change, setChange] = useState({ password: '', confirm: '' });
  const [forgotEmail, setForgotEmail] = useState('');
  const [signup, setSignup] = useState({ name: '', email: '', role: 'HOD', department: departments[0], password: '', confirm: '' });

  const tab = mode === 'signup' || mode === 'signup-done' ? 'signup' : 'login';
  const showTabs = ['login', 'signup', 'signup-done', 'forgot', 'forgot-sent'].includes(mode);

  useEffect(() => {
    const t = setTimeout(() => { if (firstRef.current) firstRef.current.focus({ preventScroll: true }); }, FAST ? 0 : 900);
    return () => clearTimeout(t);
  }, [mode]);

  const fail = (message) => {
    setError(message);
    setShaking(true);
    setTimeout(() => setShaking(false), 560);
  };

  const go = (next) => {
    setError('');
    setMode(next);
  };

  const finish = async (account) => {
    setWelcome(account.name);
    setMode('success');
    await wait(1100);
    setLeaving(true);
    await wait(520);
    onLogin(account);
  };

  const submitLogin = async (event) => {
    event.preventDefault();
    if (busy) return;
    setError('');
    if (!email.trim() || !password) {
      fail('Enter your email and password.');
      return;
    }
    setBusy(true);
    await wait(850);
    const result = onAuthenticate(email, password);
    setBusy(false);
    if (!result.ok) {
      fail(result.error);
      return;
    }
    try {
      if (remember) window.localStorage.setItem('nu-remember-email', email.trim());
      else window.localStorage.removeItem('nu-remember-email');
    } catch (storageError) { /* storage unavailable */ }
    if (result.account.mustChange) {
      setPendingAccount(result.account);
      setChange({ password: '', confirm: '' });
      go('change');
      return;
    }
    finish(result.account);
  };

  const submitChange = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!passwordOk(change.password)) {
      fail('Choose a password with at least 8 characters, using letters and numbers.');
      return;
    }
    if (change.password !== change.confirm) {
      fail('The two passwords do not match.');
      return;
    }
    if (change.password === pendingAccount.password) {
      fail('The new password must be different from the temporary one.');
      return;
    }
    setBusy(true);
    await wait(600);
    onChangePassword(pendingAccount.id, change.password);
    setBusy(false);
    finish({ ...pendingAccount, password: change.password, mustChange: false });
  };

  const submitSignup = async (event) => {
    event.preventDefault();
    if (busy) return;
    const f = signup;
    if (f.name.trim().length < 3) { fail('Please enter your full name.'); return; }
    if (!emailOk(f.email)) { fail('Enter a valid email address.'); return; }
    if (!passwordOk(f.password)) { fail('Choose a password with at least 8 characters, using letters and numbers.'); return; }
    if (f.password !== f.confirm) { fail('The two passwords do not match.'); return; }
    setBusy(true);
    await wait(800);
    const result = onSignUp(f);
    setBusy(false);
    if (!result.ok) { fail(result.error); return; }
    setEmail(f.email.trim());
    setPassword('');
    go('signup-done');
  };

  const submitForgot = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!emailOk(forgotEmail)) { fail('Enter the email address of your account.'); return; }
    setBusy(true);
    await wait(700);
    onForgot(forgotEmail);
    setBusy(false);
    go('forgot-sent');
  };

  const fillDemo = (demo) => {
    setEmail(demo.email);
    setPassword(demo.password);
    setShow(false);
    setError('');
    setMode('login');
    setFlash((n) => n + 1);
    setDemoOpen(false);
  };

  const capsHandler = (event) => {
    if (event.getModifierState) setCaps(event.getModifierState('CapsLock'));
  };

  return (
    <div className={`auth ${leaving ? 'is-leaving' : ''}`}>
      <div className="auth-bg" style={{ backgroundImage: `url(${loginBg})` }} aria-hidden="true" />
      <div className="auth-shade" aria-hidden="true" />
      <div className="auth-orb auth-orb-a" aria-hidden="true" />
      <div className="auth-orb auth-orb-b" aria-hidden="true" />

      <header className="auth-header">
        <div className="auth-brand">
          <span className="auth-logo">
            <img src={logo} alt="Northern University seal" width="64" height="64" />
          </span>
          <div className="auth-brand-text">
            <strong>Northern University</strong>
            <span>Office of the Controller of Examinations</span>
          </div>
        </div>
        <p className="auth-badge"><Lock size={14} aria-hidden="true" /> Authorized users only</p>
      </header>

      <main className="auth-main">
        <aside className="auth-info" aria-label="About this portal">
          <h1>{facts.configured ? `${facts.examType}, ${facts.session}` : 'Examination portal'}</h1>
          <Typewriter />
          <p className="auth-lead">
            {facts.configured
              ? 'Datesheets, seating plans, invigilation and results for the four offices that run an exam session, in one workspace.'
              : 'No examination term is set yet. Sign in as the Controller, set the term, and follow the cycle through each office.'}
          </p>
          <dl className="auth-facts">
            <div><dt>Students</dt><dd>{facts.candidates}</dd></div>
            <div><dt>Faculty</dt><dd>{facts.faculty}</dd></div>
            <div><dt>Papers scheduled</dt><dd>{facts.papers || 'Not yet'}</dd></div>
            <div><dt>Exam window</dt><dd>{facts.window === 'Not set' ? 'Not yet' : facts.window}</dd></div>
          </dl>
          <ol className="auth-flow" aria-label="How an exam cycle flows">
            {FLOW.map(([who, what], i) => (
              <li key={i} style={{ '--i': i }}><b>{who}</b> {what}</li>
            ))}
          </ol>
        </aside>

        <div className="auth-side">
          <section className={`auth-card ${shaking ? 'is-shaking' : ''}`}>
            <span className="auth-card-shine" aria-hidden="true" />

            {showTabs && (
              <div className="auth-tabs" data-active={tab} role="tablist" aria-label="Account">
                <button type="button" role="tab" aria-selected={tab === 'login'} onClick={() => go('login')}>Log in</button>
                <button type="button" role="tab" aria-selected={tab === 'signup'} onClick={() => go('signup')}>Sign up</button>
                <i className="auth-tab-bar" aria-hidden="true" />
              </div>
            )}

            <div className="auth-pane" key={mode}>
              {mode === 'login' && (
                <form onSubmit={submitLogin} noValidate>
                  <h3 className="auth-title">Sign in to your account</h3>
                  <p className="auth-sub">Use your university email and password.</p>

                  <div className={flash ? 'auth-flash' : ''} key={`f-${flash}`}>
                    <Field icon={User} label="University email">
                      <input
                        ref={firstRef}
                        type="text"
                        inputMode="email"
                        autoComplete="username"
                        placeholder="University email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        aria-label="Email"
                      />
                    </Field>
                    <Field
                      icon={Lock}
                      label="Password"
                      trailing={
                        <button type="button" className="auth-eye" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
                          {show ? <EyeOff size={16} /> : <Eye size={16} />}<span>{show ? 'HIDE' : 'SHOW'}</span>
                        </button>
                      }
                    >
                      <input
                        type={show ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onKeyUp={capsHandler}
                        onKeyDown={capsHandler}
                        aria-label="Password"
                      />
                    </Field>
                  </div>
                  {caps && <p className="auth-caps"><AlertTriangle size={14} aria-hidden="true" /> Caps Lock is on</p>}

                  <div className="auth-row">
                    <label className="auth-check">
                      <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                      <span className="auth-box" aria-hidden="true"><CheckCircle size={13} /></span>
                      Remember me
                    </label>
                    <button type="button" className="auth-link" onClick={() => { setForgotEmail(email); go('forgot'); }}>Forgot password?</button>
                  </div>

                  <ErrorLine message={error} />

                  <button type="submit" className="auth-btn" disabled={busy}>
                    {busy ? <><span className="auth-spinner" aria-hidden="true" /> Signing in…</> : 'Sign In'}
                  </button>

                  <div className="auth-or"><span>Or</span></div>
                  <button type="button" className="auth-btn auth-btn-ghost" onClick={() => setSsoNote((v) => !v)}>
                    <ShieldCheck size={16} aria-hidden="true" /> Sign in with university SSO
                  </button>
                  {ssoNote && <p className="auth-note">Single sign-on is not connected in this demo build. Please use your portal email and password.</p>}

                  <p className="auth-foot">Don&rsquo;t have an account? <button type="button" className="auth-link strong" onClick={() => go('signup')}>Sign up</button></p>
                </form>
              )}

              {mode === 'signup' && (
                <form onSubmit={submitSignup} noValidate>
                  <h3 className="auth-title">Request an account</h3>
                  <p className="auth-sub">The System Admin approves new accounts before they can sign in.</p>
                  <Field icon={User} label="Full name">
                    <input ref={firstRef} type="text" autoComplete="name" placeholder="Full name" value={signup.name} onChange={(e) => setSignup({ ...signup, name: e.target.value })} aria-label="Full name" />
                  </Field>
                  <Field icon={Mail} label="University email">
                    <input type="text" inputMode="email" autoComplete="email" placeholder="University email" value={signup.email} onChange={(e) => setSignup({ ...signup, email: e.target.value })} aria-label="University email" />
                  </Field>
                  <div className="auth-two">
                    <label className="auth-select">
                      <span className="sr-only">Role</span>
                      <select value={signup.role} onChange={(e) => setSignup({ ...signup, role: e.target.value })} aria-label="Role requested">
                        <option value="HOD">HOD</option>
                        <option value="DEPUTY">Deputy Controller</option>
                      </select>
                      <ChevronDown size={15} aria-hidden="true" />
                    </label>
                    {signup.role === 'HOD' ? (
                      <label className="auth-select">
                        <span className="sr-only">Department</span>
                        <select value={signup.department} onChange={(e) => setSignup({ ...signup, department: e.target.value })} aria-label="Department">
                          {departments.map((d) => <option key={d}>{d}</option>)}
                        </select>
                        <ChevronDown size={15} aria-hidden="true" />
                      </label>
                    ) : <span />}
                  </div>
                  <Field icon={Lock} label="Password">
                    <input type="password" autoComplete="new-password" placeholder="Create a password" value={signup.password} onChange={(e) => setSignup({ ...signup, password: e.target.value })} aria-label="Create a password" />
                  </Field>
                  <Strength value={signup.password} />
                  <Field icon={Lock} label="Confirm password">
                    <input type="password" autoComplete="new-password" placeholder="Confirm password" value={signup.confirm} onChange={(e) => setSignup({ ...signup, confirm: e.target.value })} aria-label="Confirm password" />
                  </Field>
                  <ErrorLine message={error} />
                  <button type="submit" className="auth-btn" disabled={busy}>
                    {busy ? <><span className="auth-spinner" aria-hidden="true" /> Sending request…</> : 'Request account'}
                  </button>
                  <p className="auth-foot">Already have an account? <button type="button" className="auth-link strong" onClick={() => go('login')}>Log In</button></p>
                </form>
              )}

              {mode === 'signup-done' && (
                <div className="auth-done">
                  <BigCheck />
                  <h3 className="auth-title">Request sent</h3>
                  <p className="auth-sub">Your account is waiting for the System Admin to approve it. After approval you can sign in with <b>{email}</b>.</p>
                  <button type="button" className="auth-btn" onClick={() => go('login')}>Back to log in</button>
                </div>
              )}

              {mode === 'forgot' && (
                <form onSubmit={submitForgot} noValidate>
                  <button type="button" className="auth-back" onClick={() => go('login')}><ArrowLeft size={15} /> Back</button>
                  <h3 className="auth-title">Forgot password?</h3>
                  <p className="auth-sub">Enter your account email. The System Admin is notified and sets a temporary password for you.</p>
                  <Field icon={Mail} label="Account email">
                    <input ref={firstRef} type="text" inputMode="email" placeholder="University email" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} aria-label="Account email" />
                  </Field>
                  <ErrorLine message={error} />
                  <button type="submit" className="auth-btn" disabled={busy}>
                    {busy ? <><span className="auth-spinner" aria-hidden="true" /> Sending…</> : 'Send reset request'}
                  </button>
                </form>
              )}

              {mode === 'forgot-sent' && (
                <div className="auth-done">
                  <BigCheck />
                  <h3 className="auth-title">Request sent</h3>
                  <p className="auth-sub">If an account exists for <b>{forgotEmail}</b>, the System Admin has been told. You will get a temporary password and choose a new one at your next login.</p>
                  <button type="button" className="auth-btn" onClick={() => go('login')}>Back to log in</button>
                </div>
              )}

              {mode === 'change' && (
                <form onSubmit={submitChange} noValidate>
                  <h3 className="auth-title">Choose a new password</h3>
                  <p className="auth-sub">You signed in with a temporary password. Pick your own to continue.</p>
                  <Field icon={KeyRound} label="New password">
                    <input ref={firstRef} type="password" autoComplete="new-password" placeholder="New password" value={change.password} onChange={(e) => setChange({ ...change, password: e.target.value })} aria-label="New password" />
                  </Field>
                  <Strength value={change.password} />
                  <Field icon={KeyRound} label="Confirm new password">
                    <input type="password" autoComplete="new-password" placeholder="Confirm new password" value={change.confirm} onChange={(e) => setChange({ ...change, confirm: e.target.value })} aria-label="Confirm new password" />
                  </Field>
                  <ErrorLine message={error} />
                  <button type="submit" className="auth-btn" disabled={busy}>
                    {busy ? <><span className="auth-spinner" aria-hidden="true" /> Saving…</> : 'Save and continue'}
                  </button>
                </form>
              )}

              {mode === 'success' && (
                <div className="auth-done">
                  <BigCheck />
                  <h3 className="auth-title">Welcome back</h3>
                  <p className="auth-sub"><b>{welcome}</b><br />Opening your workspace…</p>
                  <div className="auth-progress" aria-hidden="true"><i /></div>
                </div>
              )}
            </div>
          </section>

          {mode === 'login' && demoLogins.length > 0 && (
            <div className={`auth-demo ${demoOpen ? 'is-open' : ''}`}>
              <button type="button" className="auth-demo-toggle" aria-expanded={demoOpen} onClick={() => setDemoOpen((o) => !o)}>
                Need a demo login? <ChevronDown size={15} aria-hidden="true" />
              </button>
              {demoOpen && (
                <ul>
                  {demoLogins.map((d) => (
                    <li key={d.email}>
                      <button type="button" onClick={() => fillDemo(d)}>
                        <b>{d.label}</b>
                        <span>{d.email}</span>
                        <code>{d.password}</code>
                      </button>
                    </li>
                  ))}
                  <li className="auth-demo-note">Initial demo passwords. A changed password no longer matches this list.</li>
                </ul>
              )}
            </div>
          )}
        </div>
      </main>

      <footer className="auth-footer">
        <span>&copy; {new Date().getFullYear()} Northern University. All rights reserved.</span>
        <span>Need help? Contact the System Admin.</span>
      </footer>
    </div>
  );
}
