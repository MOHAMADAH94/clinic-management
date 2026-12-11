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
    if (!window.confirm('سيتم حذف جميع الحجوزات بشكل نهائي. هل أنت متأكد؟')) return;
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
    <div style={styles.wrap}>
      <div style={styles.head}>
        <div>
          <h2 style={styles.title}>سجل الأدوار المؤكدة</h2>
          <p style={styles.sub}>
            إجمالي الحجوزات: <strong>{bookings.length}</strong>
          </p>
        </div>
        <div style={styles.actions}>
          {bookings.length > 0 && (
            <>
              <button onClick={handleExport} disabled={exporting} style={{
                ...styles.primaryBtn,
                opacity: exporting ? 0.7 : 1,
                cursor: exporting ? 'wait' : 'pointer',
              }}>
                {exporting ? 'جاري التصدير...' : 'تصدير Excel'}
              </button>
              <button onClick={handleClearAll} style={styles.dangerBtn}>
                مسح الكل
              </button>
            </>
          )}
        </div>
      </div>

      {loading ? (
        <div style={styles.empty}>جاري التحميل...</div>
      ) : bookings.length === 0 ? (
        <div style={styles.empty}>لا توجد حجوزات حالياً</div>
      ) : (
        Object.entries(grouped).map(([clinicName, bks]) => (
          <div key={clinicName} style={styles.group}>
            <div style={styles.groupHead}>
              <span style={styles.groupTitle}>{clinicName}</span>
              <span style={styles.groupCount}>{bks.length} حجز</span>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    {['رقم الدور', 'اسم المريض', 'الرقم الوطني', 'اسم الأم', 'تاريخ الولادة', 'مكان الولادة', 'الجنس', 'الحالة الاجتماعية', 'الهاتف', 'صورة الهوية', 'إجراء'].map(h => (
                      <th key={h} style={styles.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {bks.map((b) => (
                    <tr key={b.id}>
                      <td style={styles.td}>
                        <span style={styles.queue}>{b.queue_number ?? '—'}</span>
                      </td>
                      <td style={{ ...styles.td, fontWeight: 700, whiteSpace: 'nowrap' }}>{b.patient_name}</td>
                      <td style={styles.td}>{b.patient_id || '—'}</td>
                      <td style={{ ...styles.td, whiteSpace: 'nowrap' }}>{b.mother_name || '—'}</td>
                      <td style={{ ...styles.td, whiteSpace: 'nowrap' }}>{b.date_of_birth || '—'}</td>
                      <td style={{ ...styles.td, whiteSpace: 'nowrap' }}>{b.place_of_birth || '—'}</td>
                      <td style={styles.td}>{b.gender || '—'}</td>
                      <td style={styles.td}>{b.marital_status || '—'}</td>
                      <td style={styles.td}>{b.phone || '—'}</td>
                      <td style={styles.td}>
                        {b.id_photo_url ? (
                          <a href={b.id_photo_url} target="_blank" rel="noreferrer" style={styles.link}>
                            عرض
                          </a>
                        ) : '—'}
                      </td>
                      <td style={styles.td}>
                        <button onClick={() => handleCancel(b.id)} style={styles.cancelBtn}>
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

const styles = {
  wrap: {
    maxWidth: 1100,
    margin: '0 auto',
    padding: '1.5rem clamp(1rem, 3vw, 1.75rem) 2rem',
  },
  head: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.25rem',
    gap: 12,
    flexWrap: 'wrap',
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
  actions: {
    display: 'flex',
    gap: 8,
    flexWrap: 'wrap',
  },
  primaryBtn: {
    padding: '0.5rem 1rem',
    borderRadius: 10,
    fontSize: '0.82rem',
    background: '#2563eb',
    border: 'none',
    color: '#fff',
    fontFamily: 'inherit',
    fontWeight: 800,
  },
  dangerBtn: {
    padding: '0.5rem 1rem',
    borderRadius: 10,
    fontSize: '0.82rem',
    background: '#fff',
    border: '1px solid #fecaca',
    color: '#dc2626',
    cursor: 'pointer',
    fontFamily: 'inherit',
    fontWeight: 700,
  },
  empty: {
    textAlign: 'center',
    padding: '2.5rem',
    color: '#64748b',
    background: '#fff',
    borderRadius: 16,
    border: '1px solid #e2e8f0',
  },
  group: {
    background: '#fff',
    borderRadius: 16,
    border: '1px solid #e2e8f0',
    marginBottom: '1rem',
    overflow: 'hidden',
    boxShadow: '0 10px 30px rgba(15,23,42,0.05)',
  },
  groupHead: {
    padding: '0.85rem 1.15rem',
    background: '#eff6ff',
    borderBottom: '1px solid #dbeafe',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  groupTitle: {
    fontWeight: 800,
    color: '#1d4ed8',
    fontSize: '0.92rem',
  },
  groupCount: {
    background: '#fff',
    color: '#2563eb',
    padding: '2px 10px',
    borderRadius: 999,
    fontSize: '0.72rem',
    fontWeight: 700,
    border: '1px solid #dbeafe',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '0.82rem',
  },
  th: {
    textAlign: 'right',
    padding: '0.7rem 0.8rem',
    color: '#64748b',
    fontWeight: 700,
    fontSize: '0.75rem',
    borderBottom: '1px solid #f1f5f9',
    whiteSpace: 'nowrap',
    background: '#f8fafc',
  },
  td: {
    padding: '0.7rem 0.8rem',
    color: '#475569',
    borderBottom: '1px solid #f8fafc',
  },
  queue: {
    background: '#2563eb',
    color: '#fff',
    padding: '3px 10px',
    borderRadius: 999,
    fontSize: '0.75rem',
    fontWeight: 800,
  },
  link: {
    color: '#2563eb',
    fontWeight: 700,
    textDecoration: 'none',
  },
  cancelBtn: {
    padding: '0.3rem 0.8rem',
    borderRadius: 10,
    fontSize: '0.72rem',
    background: '#fff',
    border: '1px solid #fecaca',
    color: '#dc2626',
    cursor: 'pointer',
    fontFamily: 'inherit',
    fontWeight: 700,
  },
};
