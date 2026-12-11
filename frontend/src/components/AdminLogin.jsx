import { useState } from 'react';
import { authApi } from '../api/clinicApi';

export default function AdminLogin({ onSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('يرجى إدخال اسم المستخدم وكلمة المرور');
      triggerShake();
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await authApi.login(username.trim(), password);
      localStorage.setItem('clinic_access', res.data.access);
      localStorage.setItem('clinic_refresh', res.data.refresh);
      const me = await authApi.me();
      onSuccess(me.data);
    } catch (err) {
      const status = err.response?.status;
      if (status === 401 || status === 400) {
        setError('اسم المستخدم أو كلمة المرور غير صحيحة');
      } else {
        setError('تعذّر الاتصال بالخادم، تأكد من تشغيل Django');
      }
      triggerShake();
    } finally {
      setLoading(false);
    }
  };

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  return (
    <div style={styles.page}>
      <div style={styles.brandPane}>
        <p style={styles.brandName}>المشفى الوطني — أعزاز</p>
        <h1 style={styles.brandTitle}>إدارة العيادات الخارجية باحترافية</h1>
        <p style={styles.brandLead}>
          عيادات، حجوزات، أرقام أدوار، ولوحة تحكم — كل شيء في مكان واحد.
        </p>
        <p style={styles.brandCopy}>© 2026 المشفى الوطني — أعزاز</p>
      </div>

      <div style={styles.formPane}>
        <div
          style={{
            ...styles.card,
            animation: shake ? 'shake 0.4s ease' : 'msRise 0.4s ease',
          }}
        >
          <h2 style={styles.title}>تسجيل الدخول</h2>
          {error && <div style={styles.error}>{error}</div>}

          <label style={styles.label}>اسم المستخدم</label>
          <input
            type="text"
            value={username}
            onChange={e => setUsername(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSubmit()}
            placeholder="admin"
            autoComplete="username"
            autoFocus
            style={styles.input}
          />

          <label style={{ ...styles.label, marginTop: '1rem' }}>كلمة المرور</label>
          <div style={{ position: 'relative' }}>
            <input
              type={showPass ? 'text' : 'password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSubmit()}
              placeholder="••••••••"
              autoComplete="current-password"
              style={{ ...styles.input, paddingLeft: '2.8rem' }}
            />
            <button type="button" onClick={() => setShowPass(p => !p)} style={styles.toggle}>
              {showPass ? 'إخفاء' : 'إظهار'}
            </button>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading}
            style={{ ...styles.submit, opacity: loading ? 0.7 : 1 }}
          >
            {loading ? 'جاري التحقق...' : 'دخول'}
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100dvh',
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
    fontFamily: 'var(--font-body)',
    direction: 'rtl',
  },
  brandPane: {
    background: 'linear-gradient(135deg, #2563eb 0%, #3b82f6 55%, #60a5fa 100%)',
    color: '#fff',
    padding: 'clamp(2rem, 5vw, 3.5rem)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
  },
  brandName: {
    fontWeight: 800,
    fontSize: '1.05rem',
    marginBottom: '1.4rem',
  },
  brandTitle: {
    fontSize: 'clamp(1.7rem, 4vw, 2.4rem)',
    fontWeight: 800,
    lineHeight: 1.35,
    marginBottom: '0.9rem',
    maxWidth: '14em',
  },
  brandLead: {
    fontSize: '1rem',
    lineHeight: 1.8,
    opacity: 0.92,
    maxWidth: '34em',
    marginBottom: '2rem',
  },
  brandCopy: {
    marginTop: 'auto',
    fontSize: '0.78rem',
    opacity: 0.75,
  },
  formPane: {
    background: '#f8fafc',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1.5rem',
  },
  card: {
    background: '#fff',
    borderRadius: 16,
    width: 'min(400px, 96vw)',
    border: '1px solid #e2e8f0',
    padding: '1.5rem',
    boxShadow: '0 10px 30px rgba(15, 23, 42, 0.08)',
  },
  title: {
    fontSize: '1.35rem',
    fontWeight: 800,
    marginBottom: '1.2rem',
    color: '#0f172a',
  },
  error: {
    background: '#fef2f2',
    border: '1px solid #fecaca',
    borderRadius: 10,
    padding: '0.7rem 0.9rem',
    marginBottom: '1rem',
    fontSize: '0.84rem',
    color: '#dc2626',
  },
  label: {
    fontSize: '0.8rem',
    fontWeight: 600,
    color: '#64748b',
    display: 'block',
    marginBottom: 6,
  },
  input: {
    width: '100%',
    padding: '0.8rem 0.95rem',
    borderRadius: 10,
    border: '1px solid #e2e8f0',
    fontFamily: 'inherit',
    fontSize: '0.95rem',
    direction: 'rtl',
    background: '#fff',
  },
  toggle: {
    position: 'absolute',
    left: '0.75rem',
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '0.75rem',
    fontWeight: 700,
    color: '#2563eb',
    fontFamily: 'inherit',
  },
  submit: {
    width: '100%',
    marginTop: '1.35rem',
    padding: '0.85rem',
    borderRadius: 10,
    border: 'none',
    background: '#2563eb',
    color: '#fff',
    fontSize: '0.95rem',
    fontWeight: 800,
    cursor: 'pointer',
    fontFamily: 'inherit',
  },
};
