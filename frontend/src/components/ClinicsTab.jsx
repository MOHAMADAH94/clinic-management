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
  const [windowForm, setWindowForm] = useState({ start: '18:00', end: '22:00' });
  const [windowNotice, setWindowNotice] = useState('');
  const [windowOpen, setWindowOpen] = useState(false);
  const [savingWindow, setSavingWindow] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (filter === 'active') params.active = 'true';
      if (filter === 'disabled') params.active = 'false';
      const [cRes, sRes, wRes] = await Promise.all([
        clinicApi.list(params),
        clinicApi.stats(),
        clinicApi.bookingWindow().catch(() => ({ data: null })),
      ]);
      setClinics(cRes.data);
      setStats(sRes.data);
      if (wRes.data) {
        setWindowForm({
          start: (wRes.data.start || '18:00').slice(0, 5),
          end: (wRes.data.end || '22:00').slice(0, 5),
        });
        setWindowNotice(wRes.data.notice || '');
        setWindowOpen(!!wRes.data.open);
      }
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

  const handleSaveWindow = async () => {
    if (!windowForm.start || !windowForm.end) {
      showToast('حدد وقت الفتح والإغلاق', 'error');
      return;
    }
    setSavingWindow(true);
    try {
      const res = await clinicApi.saveBookingWindow({
        start: windowForm.start,
        end: windowForm.end,
      });
      setWindowNotice(res.data.notice || '');
      setWindowOpen(!!res.data.open);
      showToast('تم حفظ أوقات التسجيل');
    } catch (err) {
      showToast(err.response?.data?.detail || 'تعذّر حفظ أوقات التسجيل', 'error');
    } finally {
      setSavingWindow(false);
    }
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
          <p style={styles.sub}>إدارة العيادات وتسجيل الأدوار من اللوحة في أي وقت. أوقات تسجيل المرضى تُضبط أدناه.</p>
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

      <div style={styles.windowCard}>
        <div>
          <h3 style={styles.windowTitle}>أوقات تسجيل المرضى</h3>
          <p style={styles.windowHint}>
            بتوقيت سوريا. التسجيل في هذه الفترة يكون ليوم العمل التالي. خارج الوقت تبقى العيادات ظاهرة دون حجز.
          </p>
          {windowNotice && <p style={styles.windowStatus}>{windowOpen ? 'التسجيل مفتوح الآن' : 'التسجيل مغلق الآن'}</p>}
        </div>
        <div style={styles.windowRow}>
          <label style={styles.windowLabel}>
            يبدأ
            <input
              type="time"
              value={windowForm.start}
              onChange={e => setWindowForm(f => ({ ...f, start: e.target.value }))}
              style={styles.timeInput}
            />
          </label>
          <label style={styles.windowLabel}>
            ينتهي
            <input
              type="time"
              value={windowForm.end}
              onChange={e => setWindowForm(f => ({ ...f, end: e.target.value }))}
              style={styles.timeInput}
            />
          </label>
          <button type="button" onClick={handleSaveWindow} disabled={savingWindow} style={styles.primaryBtn}>
            {savingWindow ? 'جاري الحفظ...' : 'حفظ الأوقات'}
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
  windowCard: {
    background: '#fff',
    border: '1px solid #dbeafe',
    borderRadius: 16,
    padding: '1rem 1.15rem',
    marginBottom: '1.25rem',
    display: 'flex',
    justifyContent: 'space-between',
    gap: 16,
    flexWrap: 'wrap',
    alignItems: 'flex-end',
  },
  windowTitle: {
    fontSize: '1rem',
    fontWeight: 800,
    color: '#0f172a',
    marginBottom: 4,
  },
  windowHint: {
    fontSize: '0.8rem',
    color: '#64748b',
    lineHeight: 1.6,
    maxWidth: 460,
  },
  windowStatus: {
    fontSize: '0.8rem',
    fontWeight: 800,
    color: '#1d4ed8',
    marginTop: 6,
  },
  windowRow: {
    display: 'flex',
    gap: 10,
    flexWrap: 'wrap',
    alignItems: 'flex-end',
  },
  windowLabel: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
    fontSize: '0.78rem',
    fontWeight: 700,
    color: '#475569',
  },
  timeInput: {
    border: '1px solid #e2e8f0',
    borderRadius: 10,
    padding: '0.5rem 0.7rem',
    fontFamily: 'inherit',
    fontSize: '0.9rem',
    minWidth: 130,
    background: '#fff',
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
