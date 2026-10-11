import { useState, useEffect } from 'react';
import UserBookingPage from './components/UserBookingPage';
import ClinicsTab      from './components/ClinicsTab';
import BookingsTab     from './components/BookingsTab';
import AdminLogin      from './components/AdminLogin';
import { Toast, useToast } from './components/Toast';
import { authApi } from './api/clinicApi';
import './index.css';

export default function App() {
  // 'user' | 'login' | 'admin'
  const [mode, setMode]           = useState('user');
  const [adminUser, setAdminUser] = useState(null);
  const [adminTab, setAdminTab]   = useState('clinics');
  const [bookingRefresh, setBookingRefresh] = useState(0);
  const [checkingAuth, setCheckingAuth]     = useState(false);
  const { toast, showToast } = useToast();

  // إذا كان هناك توكن محفوظ، تحقق منه تلقائياً
  useEffect(() => {
    const token = localStorage.getItem('clinic_access');
    if (token) {
      setCheckingAuth(true);
      authApi.me()
        .then(res => {
          setAdminUser(res.data);
          // لا تدخل admin تلقائياً — فقط احفظ بيانات المستخدم
        })
        .catch(() => {
          localStorage.removeItem('clinic_access');
          localStorage.removeItem('clinic_refresh');
        })
        .finally(() => setCheckingAuth(false));
    }
  }, []);

  const handleLoginSuccess = (user) => {
    setAdminUser(user);
    setMode('admin');
  };

  const handleLogout = () => {
    localStorage.removeItem('clinic_access');
    localStorage.removeItem('clinic_refresh');
    setAdminUser(null);
    setMode('user');
    showToast('تم تسجيل الخروج بنجاح');
  };

  // ── شاشة تسجيل الدخول ────────────────────────────────────
  if (mode === 'login') {
    return (
      <>
        <AdminLogin onSuccess={handleLoginSuccess} />
        {/* رابط الرجوع */}
        <div style={{
          position: 'fixed', top: '1rem', right: '1rem', zIndex: 100,
        }}>
          <button onClick={() => setMode('user')} style={{
            padding: '0.45rem 1rem', borderRadius: 4,
            background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.28)',
            color: 'white', fontSize: '0.8rem', cursor: 'pointer',
            fontFamily: 'var(--font-body)', fontWeight: 600,
          }}>
            رجوع للحجز
          </button>
        </div>
      </>
    );
  }

  // ── واجهة المستخدم العادي ─────────────────────────────────
  if (mode === 'user') {
    return (
      <div style={{ position: 'relative' }}>
        <UserBookingPage />

        <div style={{
          textAlign: 'center',
          padding: '1rem 1.25rem 1.75rem',
          background: 'var(--nh-paper)',
        }}>
          <button
            onClick={() => {
              if (adminUser) {
                setMode('admin');
              } else {
                setMode('login');
              }
            }}
            style={{
              fontSize: '0.75rem',
              color: 'var(--nh-muted)',
              background: 'none',
              border: '1px solid var(--nh-line)',
              borderRadius: 4,
              padding: '6px 14px',
              cursor: 'pointer',
              fontFamily: 'var(--font-body)',
            }}
          >
            دخول الإدارة
          </button>
        </div>

        <Toast toast={toast} />
      </div>
    );
  }

  // ── لوحة الإدارة ──────────────────────────────────────────
  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--nh-paper)',
      fontFamily: 'var(--font-body)',
      direction: 'rtl',
      color: 'var(--nh-ink)',
    }}>

      <div style={{
        background: 'linear-gradient(135deg, #102428 0%, #0b3532 100%)',
        padding: '1.1rem clamp(1rem, 4vw, 2rem)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        flexWrap: 'wrap',
      }}>
        <div style={{ color: '#f4faf8' }}>
          <p style={{
            fontFamily: 'var(--font-display)',
            fontSize: '1.2rem',
            fontWeight: 700,
            marginBottom: 2,
          }}>
            المشفى الوطني — أعزاز
          </p>
          <h1 style={{ fontSize: '0.95rem', fontWeight: 600, opacity: 0.9 }}>
            لوحة إدارة العيادات الخارجية
          </h1>
          <p style={{ fontSize: '0.72rem', opacity: 0.65, marginTop: 4 }}>
            مرحباً، {adminUser?.first_name || adminUser?.username}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => setMode('user')} style={headerBtn}>
            واجهة المريض
          </button>
          <button onClick={handleLogout} style={{ ...headerBtn, borderColor: 'rgba(255,200,200,0.35)' }}>
            خروج
          </button>
        </div>
      </div>

      <div style={{
        background: '#edf5f3',
        borderBottom: '1px solid var(--nh-line)',
        padding: '0.55rem clamp(1rem, 4vw, 2rem)',
        fontSize: '0.78rem',
        color: 'var(--nh-teal)',
      }}>
        وضع الإدارة — التعديلات تُحفظ مباشرة في النظام
      </div>

      <div style={{
        display: 'flex',
        background: 'var(--nh-cloud)',
        padding: '0 clamp(1rem, 4vw, 2rem)',
        borderBottom: '1px solid var(--nh-line)',
      }}>
        {[
          { key: 'clinics', label: 'إدارة العيادات' },
          { key: 'bookings', label: 'سجل الحجوزات' },
        ].map(tab => (
          <button key={tab.key} onClick={() => setAdminTab(tab.key)} style={{
            padding: '0.9rem 1.2rem',
            fontSize: '0.9rem',
            fontWeight: 600,
            cursor: 'pointer',
            fontFamily: 'inherit',
            border: 'none',
            borderBottom: `2px solid ${adminTab === tab.key ? 'var(--nh-teal)' : 'transparent'}`,
            color: adminTab === tab.key ? 'var(--nh-teal)' : 'var(--nh-muted)',
            background: 'transparent',
            transition: 'color 0.2s',
          }}>
            {tab.label}
          </button>
        ))}
      </div>

      {adminTab === 'clinics' && (
        <ClinicsTab showToast={showToast} onBookingCreated={() => setBookingRefresh(n => n + 1)} />
      )}
      {adminTab === 'bookings' && (
        <BookingsTab showToast={showToast} refreshTrigger={bookingRefresh} />
      )}

      <Toast toast={toast} />
    </div>
  );
}

const headerBtn = {
  padding: '0.45rem 1rem',
  borderRadius: 4,
  background: 'rgba(255,255,255,0.08)',
  border: '1px solid rgba(255,255,255,0.22)',
  color: 'white',
  fontSize: '0.8rem',
  fontWeight: 600,
  cursor: 'pointer',
  fontFamily: 'inherit',
};
