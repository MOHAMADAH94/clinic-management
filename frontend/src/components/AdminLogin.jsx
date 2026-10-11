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
      <div
        style={{
          ...styles.card,
          animation: shake ? 'shake 0.4s ease' : 'nhRise 0.4s ease',
        }}
      >
        <div style={styles.header}>
          <p style={styles.brand}>المشفى الوطني — أعزاز</p>
          <h1 style={styles.title}>دخول الإدارة</h1>
          <p style={styles.lead}>لوحة إدارة العيادات الخارجية</p>
        </div>

        <div style={styles.body}>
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
            <button
              type="button"
              onClick={() => setShowPass(p => !p)}
              style={styles.toggle}
            >
              {showPass ? 'إخفاء' : 'إظهار'}
            </button>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading}
            style={{
              ...styles.submit,
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? 'جاري التحقق...' : 'تسجيل الدخول'}
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100dvh',
    background:
      'linear-gradient(160deg, #0b3532 0%, #143f3c 45%, #1a5550 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: 'var(--font-body)',
    direction: 'rtl',
    padding: '1rem',
  },
  card: {
    background: 'var(--nh-cloud)',
    borderRadius: 12,
    width: 'min(400px, 96vw)',
    border: '1px solid rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
  header: {
    padding: '1.75rem 1.5rem 1.25rem',
    background: 'linear-gradient(135deg, #102428, #0b3532)',
    color: '#f4faf8',
  },
  brand: {
    fontFamily: 'var(--font-display)',
    fontSize: '1.35rem',
    fontWeight: 700,
    marginBottom: 6,
  },
  title: {
    fontSize: '1.05rem',
    fontWeight: 700,
    marginBottom: 4,
  },
  lead: {
    fontSize: '0.82rem',
    opacity: 0.75,
  },
  body: {
    padding: '1.5rem',
  },
  error: {
    background: '#f8eaea',
    border: '1px solid #e8c3c3',
    borderRadius: 6,
    padding: '0.7rem 0.9rem',
    marginBottom: '1rem',
    fontSize: '0.84rem',
    color: 'var(--nh-danger)',
  },
  label: {
    fontSize: '0.78rem',
    fontWeight: 600,
    color: 'var(--nh-ink)',
    display: 'block',
    marginBottom: 6,
  },
  input: {
    width: '100%',
    padding: '0.75rem 0.9rem',
    borderRadius: 6,
    border: '1px solid var(--nh-line)',
    fontFamily: 'inherit',
    fontSize: '0.92rem',
    direction: 'rtl',
    background: 'var(--nh-paper)',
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
    fontWeight: 600,
    color: 'var(--nh-teal)',
    fontFamily: 'inherit',
  },
  submit: {
    width: '100%',
    marginTop: '1.35rem',
    padding: '0.85rem',
    borderRadius: 6,
    border: 'none',
    background: 'var(--nh-teal)',
    color: '#f4faf8',
    fontSize: '0.95rem',
    fontWeight: 700,
    cursor: 'pointer',
    fontFamily: 'inherit',
  },
};
