import { useState, useEffect, useCallback } from 'react';
import { bookingApi } from '../api/clinicApi';

export default function BookingsTab({ showToast, refreshTrigger }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await bookingApi.list();
      setBookings(res.data);
    } catch {
      showToast('خطأ في تحميل الحجوزات', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load, refreshTrigger]);

  const handleCancel = async (id) => {
    if (!window.confirm('إلغاء هذا الحجز؟')) return;
    await bookingApi.delete(id);
    showToast('تم إلغاء الحجز بنجاح');
    load();
  };

  const handleClearAll = async () => {
    if (!window.confirm('⚠️ سيتم حذف جميع الحجوزات بشكل نهائي. هل أنت متأكد؟')) return;
    await Promise.all(bookings.map(b => bookingApi.delete(b.id)));
    showToast('تم مسح جميع الحجوزات');
    load();
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await bookingApi.exportExcel();
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'حجوزات_العيادات.xlsx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast('تم تصدير ملف الإكسل بنجاح');
    } catch {
      showToast('تعذّر تصدير الملف', 'error');
    } finally {
      setExporting(false);
    }
  };

  const grouped = bookings.reduce((acc, b) => {
    const key = b.clinic_name;
    if (!acc[key]) acc[key] = [];
    acc[key].push(b);
    return acc;
  }, {});

  return (
    <div style={{ padding: '1.75rem 2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>📋 سجل الأدوار المؤكدة</h2>
          <p style={{ fontSize: '0.8rem', color: '#475467', marginTop: 3 }}>
            إجمالي الحجوزات: <strong>{bookings.length}</strong>
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {bookings.length > 0 && (
            <>
              <button onClick={handleExport} disabled={exporting} style={{
                padding: '0.45rem 1rem', borderRadius: 32, fontSize: '0.8rem',
                background: '#0B5E55', border: 'none', color: 'white',
                cursor: exporting ? 'wait' : 'pointer', fontFamily: 'inherit', fontWeight: 500,
                opacity: exporting ? 0.7 : 1,
              }}>
                {exporting ? '⏳ جاري التصدير...' : '📊 تصدير Excel'}
              </button>
              <button onClick={handleClearAll} style={{
                padding: '0.45rem 1rem', borderRadius: 32, fontSize: '0.8rem',
                background: 'white', border: '1px solid #FBCCC9', color: '#C73A2B',
                cursor: 'pointer', fontFamily: 'inherit', fontWeight: 500,
              }}>
                🗑 مسح الكل
              </button>
            </>
          )}
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#475467' }}>⏳ جاري التحميل...</div>
      ) : bookings.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#475467' }}>
          <div style={{ fontSize: '3rem', opacity: 0.3 }}>📅</div>
          <p style={{ marginTop: '1rem' }}>لا توجد حجوزات حالياً</p>
        </div>
      ) : (
        Object.entries(grouped).map(([clinicName, bks]) => (
          <div key={clinicName} style={{
            background: 'white', borderRadius: 20, border: '1px solid #E4E7EC',
            marginBottom: '1rem', overflow: 'hidden',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
          }}>
            <div style={{
              padding: '0.8rem 1.2rem', background: '#DCF2EF',
              borderBottom: '1px solid #E4E7EC',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <span style={{ fontWeight: 700, color: '#0B5E55', fontSize: '0.9rem' }}>
                🏥 {clinicName}
              </span>
              <span style={{
                background: 'white', color: '#1A6F8C', padding: '2px 10px',
                borderRadius: 40, fontSize: '0.72rem', fontWeight: 600,
              }}>
                {bks.length} حجز
              </span>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr>
                    {['رقم الدور', 'الاسم الثلاثي', 'الرقم الوطني', 'اسم الأم', 'تاريخ الولادة', 'مكان الولادة', 'الجنس', 'الحالة الاجتماعية', 'الهاتف', 'إجراء'].map(h => (
                      <th key={h} style={{
                        textAlign: 'right', padding: '0.7rem 0.8rem',
                        color: '#475467', fontWeight: 600, fontSize: '0.75rem',
                        borderBottom: '1px solid #F2F4F7', whiteSpace: 'nowrap',
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {bks.map((b) => (
                    <tr key={b.id} style={{ transition: 'background 0.15s' }}
                      onMouseEnter={e => e.currentTarget.style.background = '#F9FAFB'}
                      onMouseLeave={e => e.currentTarget.style.background = ''}>
                      <td style={{ padding: '0.7rem 0.8rem' }}>
                        <span style={{
                          background: '#0B5E55', color: 'white',
                          padding: '3px 10px', borderRadius: 40, fontSize: '0.75rem', fontWeight: 700,
                        }}>
                          {b.queue_number ?? '—'}
                        </span>
                      </td>
                      <td style={{ padding: '0.7rem 0.8rem', fontWeight: 600, whiteSpace: 'nowrap' }}>{b.patient_name}</td>
                      <td style={{ padding: '0.7rem 0.8rem', color: '#475467' }}>{b.patient_id || '—'}</td>
                      <td style={{ padding: '0.7rem 0.8rem', color: '#475467', whiteSpace: 'nowrap' }}>{b.mother_name || '—'}</td>
                      <td style={{ padding: '0.7rem 0.8rem', color: '#475467', whiteSpace: 'nowrap' }}>{b.date_of_birth || '—'}</td>
                      <td style={{ padding: '0.7rem 0.8rem', color: '#475467', whiteSpace: 'nowrap' }}>{b.place_of_birth || '—'}</td>
                      <td style={{ padding: '0.7rem 0.8rem', color: '#475467' }}>{b.gender || '—'}</td>
                      <td style={{ padding: '0.7rem 0.8rem', color: '#475467' }}>{b.marital_status || '—'}</td>
                      <td style={{ padding: '0.7rem 0.8rem', color: '#475467' }}>{b.phone || '—'}</td>
                      <td style={{ padding: '0.7rem 0.8rem' }}>
                        <button onClick={() => handleCancel(b.id)} style={{
                          padding: '0.3rem 0.8rem', borderRadius: 32, fontSize: '0.72rem',
                          background: 'white', border: '1px solid #FBCCC9', color: '#C73A2B',
                          cursor: 'pointer', fontFamily: 'inherit', fontWeight: 500,
                        }}>
                          إلغاء
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
