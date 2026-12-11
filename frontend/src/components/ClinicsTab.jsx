import { useState, useEffect, useCallback } from 'react';
import { clinicApi, bookingApi } from '../api/clinicApi';
import ClinicCard from './ClinicCard';
import ClinicModal from './ClinicModal';
import BookingModal from './BookingModal';
import StatsBar from './StatsBar';

export default function ClinicsTab({ showToast, onBookingCreated }) {
  const [clinics, setClinics] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [clinicModal, setClinicModal] = useState({ open: false, clinic: null });
  const [bookModal, setBookModal] = useState({ open: false, clinic: null });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (filter === 'active') params.active = 'true';
      if (filter === 'disabled') params.active = 'false';
      const [cRes, sRes] = await Promise.all([clinicApi.list(params), clinicApi.stats()]);
      setClinics(cRes.data);
      setStats(sRes.data);
    } catch {
      showToast('خطأ في تحميل البيانات', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, filter]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const t = setTimeout(() => load(), 350);
    return () => clearTimeout(t);
  }, [search]);

  const handleSaveClinic = async (data) => {
    if (clinicModal.clinic) {
      await clinicApi.update(clinicModal.clinic.id, data);
      showToast('تم تحديث بيانات العيادة');
    } else {
      await clinicApi.create(data);
      showToast('تم إضافة العيادة بنجاح');
    }
    load();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('حذف العيادة سيؤدي إلى إلغاء جميع حجوزاتها. متابعة؟')) return;
    await clinicApi.delete(id);
    showToast('تم حذف العيادة');
    load();
  };

  const handleToggle = async (id) => {
    const res = await clinicApi.toggleActive(id);
    showToast(res.data.message);
    load();
  };

  const handleBook = async (data) => {
    const res = await bookingApi.create(data);
    const q = res.data.queue_number;
    showToast(q != null ? `تم الحجز — رقم الدور: ${q}` : 'تم تأكيد الحجز بنجاح');
    onBookingCreated();
    load();
  };

  return (
    <div style={styles.wrap}>
      <StatsBar stats={stats} loading={loading} />

      <div style={styles.head}>
        <div>
          <h2 style={styles.title}>قائمة العيادات</h2>
          <p style={styles.sub}>إدارة العيادات وتسجيل الأدوار من لوحة موحّدة</p>
        </div>
        <div style={styles.headActions}>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="بحث بالعيادة أو الطبيب..."
            style={styles.input}
          />
          <button onClick={() => setClinicModal({ open: true, clinic: null })} style={styles.primaryBtn}>
            عيادة جديدة
          </button>
        </div>
      </div>

      <div style={styles.filters}>
        {[['all', 'جميع العيادات'], ['active', 'نشطة فقط'], ['disabled', 'معطّلة']].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            style={{
              ...styles.chip,
              ...(filter === key ? styles.chipOn : null),
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={styles.empty}>جاري التحميل...</div>
      ) : clinics.length === 0 ? (
        <div style={styles.empty}>لا توجد عيادات مطابقة</div>
      ) : (
        <div style={styles.grid}>
          {clinics.map(c => (
            <ClinicCard
              key={c.id}
              clinic={c}
              onBook={(clinic) => setBookModal({ open: true, clinic })}
              onEdit={(clinic) => setClinicModal({ open: true, clinic })}
              onToggle={handleToggle}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      <ClinicModal
        isOpen={clinicModal.open}
        onClose={() => setClinicModal({ open: false, clinic: null })}
        onSave={handleSaveClinic}
        clinic={clinicModal.clinic}
      />

      <BookingModal
        isOpen={bookModal.open}
        onClose={() => setBookModal({ open: false, clinic: null })}
        onBook={handleBook}
        clinic={bookModal.clinic}
      />
    </div>
  );
}

const styles = {
  wrap: {
    maxWidth: 1100,
    margin: '0 auto',
    padding: '1.5rem clamp(1rem, 3vw, 1.75rem) 2rem',
  },
  head: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: '1rem',
    marginBottom: '1rem',
  },
  title: {
    fontSize: '1.25rem',
    fontWeight: 800,
    color: '#0f172a',
  },
  sub: {
    fontSize: '0.85rem',
    color: '#64748b',
    marginTop: 4,
  },
  headActions: {
    display: 'flex',
    gap: 10,
    flexWrap: 'wrap',
  },
  input: {
    border: '1px solid #e2e8f0',
    borderRadius: 10,
    padding: '0.55rem 0.95rem',
    width: 240,
    fontFamily: 'inherit',
    fontSize: '0.85rem',
    direction: 'rtl',
    background: '#fff',
  },
  primaryBtn: {
    padding: '0.55rem 1.1rem',
    borderRadius: 10,
    background: '#2563eb',
    color: '#fff',
    border: 'none',
    fontFamily: 'inherit',
    fontSize: '0.85rem',
    fontWeight: 800,
    cursor: 'pointer',
  },
  filters: {
    display: 'flex',
    gap: 8,
    marginBottom: '1.25rem',
    flexWrap: 'wrap',
  },
  chip: {
    padding: '0.4rem 0.95rem',
    borderRadius: 999,
    fontSize: '0.82rem',
    fontWeight: 700,
    background: '#fff',
    border: '1px solid #e2e8f0',
    color: '#64748b',
    cursor: 'pointer',
    fontFamily: 'inherit',
  },
  chipOn: {
    background: '#2563eb',
    borderColor: '#2563eb',
    color: '#fff',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '1rem',
  },
  empty: {
    textAlign: 'center',
    padding: '2.5rem',
    color: '#64748b',
    background: '#fff',
    borderRadius: 16,
    border: '1px solid #e2e8f0',
  },
};
