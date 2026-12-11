import { useState, useEffect } from 'react';
import UserBookingPage from './components/UserBookingPage';
import ClinicsTab from './components/ClinicsTab';
import BookingsTab from './components/BookingsTab';
import AdminLogin from './components/AdminLogin';
import { Toast, useToast } from './components/Toast';
import { authApi } from './api/clinicApi';
import './index.css';

export default function App() {
  const [mode, setMode] = useState('user');
  const [adminUser, setAdminUser] = useState(null);
  const [adminTab, setAdminTab] = useState('clinics');
  const [bookingRefresh, setBookingRefresh] = useState(0);
  const { toast, showToast } = useToast();

  useEffect(() => {
    const token = localStorage.getItem('clinic_access');
    if (token) {
      authApi.me()
        .then(res => setAdminUser(res.data))
        .catch(() => {
          localStorage.removeItem('clinic_access');
          localStorage.removeItem('clinic_refresh');
        });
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

  if (mode === 'login') {
    return (
      <>
        <AdminLogin onSuccess={handleLoginSuccess} />
        <div style={{ position: 'fixed', top: '1rem', right: '1rem', zIndex: 100 }}>
          <button
            onClick={() => setMode('user')}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: 10,
              background: 'rgba(255,255,255,0.18)',
              border: '1px solid rgba(255,255,255,0.35)',
              color: '#fff',
              fontSize: '0.8rem',
              cursor: 'pointer',
              fontFamily: 'var(--font-body)',
              fontWeight: 700,
            }}
          >
            رجوع للحجز
          </button>
        </div>
      </>
    );
  }

  if (mode === 'user') {
    return (
      <div style={{ position: 'relative' }}>
        <UserBookingPage />
        <div style={{ textAlign: 'center', padding: '0.25rem 1.25rem 2rem' }}>
          <button
            onClick={() => setMode(adminUser ? 'admin' : 'login')}
            style={{
              fontSize: '0.78rem',
              color: '#64748b',
              background: '#fff',
              border: '1px solid #e2e8f0',
              borderRadius: 10,
              padding: '0.45rem 1rem',
              cursor: 'pointer',
              fontFamily: 'var(--font-body)',
              fontWeight: 700,
            }}
          >
            دخول الإدارة
          </button>
        </div>
        <Toast toast={toast} />
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#f8fafc',
      fontFamily: 'var(--font-body)',
      direction: 'rtl',
      color: '#0f172a',
    }}>
      <div style={{
        background: 'linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)',
        padding: '1.1rem clamp(1rem, 4vw, 2rem)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        flexWrap: 'wrap',
      }}>
        <div style={{ color: '#fff' }}>
          <p style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: 2 }}>
            المشفى الوطني — أعزاز
          </p>
          <h1 style={{ fontSize: '0.95rem', fontWeight: 700, opacity: 0.95 }}>
            لوحة إدارة العيادات الخارجية
          </h1>
          <p style={{ fontSize: '0.72rem', opacity: 0.85, marginTop: 4 }}>
            مرحباً، {adminUser?.first_name || adminUser?.username}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => setMode('user')} style={headerBtn}>واجهة المريض</button>
          <button onClick={handleLogout} style={{ ...headerBtn, borderColor: 'rgba(254,202,202,0.55)' }}>خروج</button>
        </div>
      </div>

      <div style={{
        background: '#eff6ff',
        borderBottom: '1px solid #dbeafe',
        padding: '0.55rem clamp(1rem, 4vw, 2rem)',
        fontSize: '0.78rem',
        color: '#1d4ed8',
        fontWeight: 700,
      }}>
        وضع الإدارة — التعديلات تُحفظ مباشرة في النظام
      </div>

      <div style={{
        display: 'flex',
        background: '#fff',
        padding: '0 clamp(1rem, 4vw, 2rem)',
        borderBottom: '1px solid #e2e8f0',
        gap: 4,
      }}>
        {[
          { key: 'clinics', label: 'إدارة العيادات' },
          { key: 'bookings', label: 'سجل الحجوزات' },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setAdminTab(tab.key)}
            style={{
              padding: '0.95rem 1.2rem',
              fontSize: '0.9rem',
              fontWeight: 800,
              cursor: 'pointer',
              fontFamily: 'inherit',
              border: 'none',
              borderBottom: `2px solid ${adminTab === tab.key ? '#2563eb' : 'transparent'}`,
              color: adminTab === tab.key ? '#2563eb' : '#64748b',
              background: 'transparent',
            }}
          >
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
  padding: '0.5rem 1rem',
  borderRadius: 10,
  background: 'rgba(255,255,255,0.14)',
  border: '1px solid rgba(255,255,255,0.3)',
  color: '#fff',
  fontSize: '0.8rem',
  fontWeight: 700,
  cursor: 'pointer',
  fontFamily: 'inherit',
};
