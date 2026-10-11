import { useState, useEffect, useCallback } from 'react';
import { clinicApi } from '../api/clinicApi';
import ClinicCard from './ClinicCard';
import ClinicModal from './ClinicModal';
import BookingModal from './BookingModal';
import StatsBar from './StatsBar';
import { bookingApi } from '../api/clinicApi';

export default function ClinicsTab({ showToast, onBookingCreated }) {
  const [clinics, setClinics] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all | active | disabled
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

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => load(), 350);
    return () => clearTimeout(t);
  }, [search]);

  const handleSaveClinic = async (data) => {
    if (clinicModal.clinic) {
      await clinicApi.update(clinicModal.clinic.id, data);
      showToast('✅ تم تحديث بيانات العيادة');
    } else {
      await clinicApi.create(data);
      showToast('✅ تم إضافة العيادة بنجاح');
    }
    load();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('حذف العيادة سيؤدي إلى إلغاء جميع حجوزاتها. متابعة؟')) return;
    await clinicApi.delete(id);
    showToast('🗑 تم حذف العيادة');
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
    showToast(q != null ? `✅ تم الحجز — رقم الدور: ${q}` : '✅ تم تأكيد الحجز بنجاح');
    onBookingCreated();
    load();
  };

  return (
    <div style={{ padding: '1.75rem 2rem' }}>
      <StatsBar stats={stats} loading={loading} />

      {/* Section header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
        <span style={{ fontSize: '1.2rem', fontWeight: 700, color: '#1D2939' }}>🏥 قائمة العيادات</span>
        <div style={{ display: 'flex', gap: 10 }}>
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="🔍 بحث بالعيادة أو الطبيب..."
            style={{
              border: '1px solid #D0D5DD', borderRadius: 40, padding: '0.5rem 1rem',
              width: 240, fontFamily: 'inherit', fontSize: '0.85rem', direction: 'rtl',
            }}
          />
          <button onClick={() => setClinicModal({ open: true, clinic: null })} style={{
            padding: '0.5rem 1.1rem', borderRadius: 32, background: '#0B5E55',
            color: 'white', border: 'none', fontFamily: 'inherit', fontSize: '0.85rem',
            fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
          }}>
            ＋ عيادة جديدة
          </button>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 8, marginBottom: '1.5rem' }}>
        {[['all', 'جميع العيادات'], ['active', 'نشطة فقط'], ['disabled', 'معطّلة']].map(([key, label]) => (
          <button key={key} onClick={() => setFilter(key)} style={{
            padding: '0.4rem 1rem', borderRadius: 40, fontSize: '0.82rem', fontWeight: 500,
            background: filter === key ? '#0B5E55' : 'transparent',
            border: `1px solid ${filter === key ? '#0B5E55' : '#D0D5DD'}`,
            color: filter === key ? 'white' : '#475467', cursor: 'pointer',
          }}>
            {label}
          </button>
        ))}
      </div>

      {/* Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#475467' }}>⏳ جاري التحميل...</div>
      ) : clinics.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#475467' }}>
          <div style={{ fontSize: '3rem', opacity: 0.3 }}>🏥</div>
          <p style={{ marginTop: '1rem' }}>لا توجد عيادات مطابقة</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '1.25rem' }}>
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
