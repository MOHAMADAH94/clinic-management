import { useState, useEffect, useCallback } from 'react';
import { clinicApi, bookingApi } from '../api/clinicApi';
import BookingModal from './BookingModal';
import { Toast, useToast } from './Toast';

const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
const HERO_IMG = `${process.env.PUBLIC_URL || ''}/img.jpg`;

export default function UserBookingPage() {
  const [clinics, setClinics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dayFilter, setDayFilter] = useState('all');
  const [bookModal, setBookModal] = useState({ open: false, clinic: null });
  const [successBooking, setSuccessBooking] = useState(null);
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [lookupResults, setLookupResults] = useState(null);
  const [bookingWindow, setBookingWindow] = useState(null);
  const { toast, showToast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, win] = await Promise.all([
        clinicApi.list({ active: 'true', search }),
        clinicApi.bookingWindow().catch(() => ({ data: null })),
      ]);
      setClinics(res.data);
      if (win.data) setBookingWindow(win.data);
    } catch {
      showToast('تعذّر تحميل العيادات، تأكد من تشغيل الخادم', 'error');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(() => load(), 300);
    return () => clearTimeout(t);
  }, [load]);

  const filtered = dayFilter === 'all'
    ? clinics
    : clinics.filter(c => c.day === dayFilter);

  const handleBook = async (data) => {
    const res = await bookingApi.create(data);
    const clinic = clinics.find(c => c.id === data.clinic);
    setSuccessBooking({
      clinicName: clinic?.name,
      doctor: clinic?.doctor,
      patientName: data.patient_name,
      queueNumber: res.data.queue_number,
    });
    load();
  };

  const handleLookup = async (e) => {
    e?.preventDefault();
    const phone = lookupPhone.trim();
    if (!phone) {
      setLookupError('أدخل رقم الهاتف');
      setLookupResults(null);
      return;
    }
    setLookupLoading(true);
    setLookupError('');
    setLookupResults(null);
    try {
      const res = await bookingApi.lookup(phone);
      setLookupResults(res.data.results || []);
    } catch (err) {
      setLookupError(err.response?.data?.detail || 'تعذّر الاستعلام، حاول مرة أخرى');
      setLookupResults([]);
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <div style={s.page}>
      <div style={s.credit}>
        إعداد وتصميم المهندس <b>محمد أحمد حمدان</b> — غفر الله له ولوالديه
      </div>

      <section style={s.heroSplit}>
        <div style={s.heroBrand}>
          <div
            style={{
              ...s.heroBrandImg,
              backgroundImage: `url(${HERO_IMG})`,
            }}
            aria-hidden="true"
          />
          <div style={s.heroBrandShade} aria-hidden="true" />
          <div style={s.heroBrandContent}>
            <p style={s.logo}>المشفى الوطني — أعزاز</p>
            <h1 style={s.heroH1}>حجز العيادات الخارجية باحترافية</h1>
            <p style={s.heroLead}>
              سجّل دورك أو استعلم برقم الهاتف — كل شيء في مكان واحد وبواجهة سهلة.
            </p>
            <div style={s.heroBtns}>
              <a href="#clinics" style={s.btnWhite}>اختر عيادتك</a>
              <a href="#lookup" style={s.btnGhost}>استعلام عن حجز</a>
            </div>
            <p style={s.heroCopy}>© 2026 المشفى الوطني — أعزاز</p>
          </div>
        </div>

        <div style={s.heroPanel}>
          <div style={s.heroCard} id="lookup">
            <h2 style={s.cardTitle}>استعلام عن الحجز</h2>
            <p style={s.cardSub}>أدخل رقم الهاتف المستخدم عند التسجيل</p>
            <form onSubmit={handleLookup} style={s.formRow}>
              <label style={s.label}>رقم الهاتف</label>
              <input
                value={lookupPhone}
                onChange={e => setLookupPhone(e.target.value)}
                placeholder="09xxxxxxxx"
                inputMode="tel"
                style={s.input}
              />
              <button type="submit" disabled={lookupLoading} style={s.btnPrimary}>
                {lookupLoading ? 'جاري البحث...' : 'استعلام'}
              </button>
            </form>
            {lookupError && <p style={s.error}>{lookupError}</p>}
            {lookupResults && lookupResults.length > 0 && (
              <div style={s.resultList}>
                {lookupResults.map((b, i) => (
                  <div key={`${b.queue_number}-${i}`} style={s.resultItem}>
                    <div style={s.queueBadge}>
                      <span>رقم الدور</span>
                      <strong>{b.queue_number ?? '—'}</strong>
                    </div>
                    <div style={s.resultMeta}>
                      <div><span style={s.metaLabel}>اسم المريض:</span> {b.patient_name}</div>
                      <div><span style={s.metaLabel}>اسم الطبيب:</span> {b.doctor}</div>
                      <div><span style={s.metaLabel}>العيادة:</span> {b.clinic_name}</div>
                      <div><span style={s.metaLabel}>اليوم:</span> {b.day}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section id="clinics" style={s.wrap}>
        <div style={s.sectionHead}>
          <h2 style={s.sectionTitle}>العيادات المتاحة</h2>
          <p style={s.sectionSub}>اختر العيادة وسجّل بياناتك للحصول على رقم الدور</p>
          <div style={{
            ...s.windowNotice,
            ...(bookingWindow && bookingWindow.open === false ? s.windowClosed : null),
          }}>
            {bookingWindow?.notice
              || 'يبدأ التسجيل الساعة 6:00 مساءً ويغلق الساعة 10:00 مساءً بتوقيت سوريا. الحجز ليوم العمل التالي. خارج هذا الوقت تبقى العيادات ظاهرة دون إمكانية التسجيل.'}
            {bookingWindow && (
              <strong style={{ display: 'block', marginTop: 6 }}>
                {bookingWindow.open ? 'الحجز مفتوح الآن' : 'الحجز مغلق حالياً — العيادات للعرض فقط'}
              </strong>
            )}
          </div>
        </div>

        <div style={s.toolbar}>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="ابحث باسم العيادة أو الطبيب..."
            style={s.input}
          />
          <div style={s.days}>
            {[['all', 'الكل'], ...DAYS.map(d => [d, d])].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setDayFilter(key)}
                style={{
                  ...s.chip,
                  ...(dayFilter === key ? s.chipOn : null),
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <LoadingList />
        ) : filtered.length === 0 ? (
          <div style={s.empty}>لا توجد عيادات مطابقة</div>
        ) : (
          <div style={s.grid}>
            {filtered.map((c, i) => (
              <ClinicCard
                key={c.id}
                clinic={c}
                index={i}
                bookingClosed={bookingWindow?.open === false}
                onBook={() => setBookModal({ open: true, clinic: c })}
              />
            ))}
          </div>
        )}
      </section>

      <footer style={s.footer}>
        المشفى الوطني في أعزاز · نظام حجز العيادات الخارجية
      </footer>

      <BookingModal
        isOpen={bookModal.open}
        onClose={() => setBookModal({ open: false, clinic: null })}
        onBook={handleBook}
        clinic={bookModal.clinic}
        bookingClosed={bookingWindow?.open === false}
        closedMessage={bookingWindow?.closed_message}
      />

      {successBooking && (
        <SuccessOverlay booking={successBooking} onClose={() => setSuccessBooking(null)} />
      )}

      <Toast toast={toast} />
    </div>
  );
}

function ClinicCard({ clinic, index, onBook, bookingClosed }) {
  const full = clinic.free_slots === 0;
  const pct = clinic.occupancy_percent || 0;
  const blocked = full || bookingClosed;
  const btnLabel = bookingClosed ? 'الحجز مغلق الآن' : full ? 'الأدوار مكتملة' : 'احصل على رقم دور';

  return (
    <article style={{ ...s.clinicCard, animation: `msRise 0.4s ease ${Math.min(index * 0.04, 0.3)}s both` }}>
      <div style={s.clinicTop}>
        <div>
          <h3 style={s.clinicName}>{clinic.name}</h3>
          <p style={s.clinicDoc}>{clinic.doctor}</p>
        </div>
        <span style={s.dayTag}>{clinic.day}</span>
      </div>
      <div style={s.barTrack}>
        <div
          style={{
            ...s.barFill,
            width: `${pct}%`,
            background: full ? 'var(--ms-danger)' : pct >= 65 ? 'var(--ms-warn)' : 'var(--ms-blue)',
          }}
        />
      </div>
      <div style={s.clinicBottom}>
        <span style={{ color: blocked ? 'var(--ms-danger)' : 'var(--ms-ok)', fontWeight: 700, fontSize: '0.85rem' }}>
          {bookingClosed ? 'خارج أوقات الحجز' : full ? 'مكتمل' : `نسبة الامتلاء ${pct}%`}
        </span>
        <button
          type="button"
          disabled={blocked}
          onClick={onBook}
          style={{ ...s.btnPrimary, ...(blocked ? s.btnDisabled : null), width: 'auto', padding: '0.65rem 1rem', marginTop: 0 }}
        >
          {btnLabel}
        </button>
      </div>
    </article>
  );
}

function LoadingList() {
  return (
    <div style={s.grid}>
      {[1, 2, 3, 4].map(i => (
        <div key={i} style={{ ...s.clinicCard, minHeight: 140 }}>
          <div style={{ ...s.skel, width: '55%', height: 18, marginBottom: 10 }} />
          <div style={{ ...s.skel, width: '35%', height: 12, marginBottom: 18 }} />
          <div style={{ ...s.skel, width: '100%', height: 6 }} />
        </div>
      ))}
    </div>
  );
}

function SuccessOverlay({ booking, onClose }) {
  return (
    <div style={s.overlay}>
      <div style={s.success}>
        <h2 style={s.cardTitle}>تم تسجيل دورك</h2>
        <p style={s.cardSub}>احتفظ برقم الدور وانتظر النداء حسب الترتيب</p>
        {booking.queueNumber != null && (
          <div style={s.bigQueue}>
            <span>رقم الدور</span>
            <strong style={{ display: 'block', fontSize: '2.2rem', marginTop: 4 }}>{booking.queueNumber}</strong>
          </div>
        )}
        <p style={{ color: 'var(--ms-blue)', fontWeight: 700, marginBottom: 14 }}>
          تمنياتنا لكم بالشفاء العاجل إن شاء الله
        </p>
        <div style={s.successMeta}>
          <div><span style={s.muted}>المريض</span> {booking.patientName}</div>
          <div><span style={s.muted}>العيادة</span> {booking.clinicName}</div>
          <div><span style={s.muted}>الطبيب</span> {booking.doctor}</div>
        </div>
        <button type="button" onClick={onClose} style={s.btnPrimary}>تسجيل دور آخر</button>
      </div>
    </div>
  );
}

const s = {
  page: {
    minHeight: '100vh',
    background: 'var(--ms-bg)',
    fontFamily: 'var(--font-body)',
    direction: 'rtl',
    color: 'var(--ms-ink)',
  },
  credit: {
    textAlign: 'center',
    padding: '0.65rem 1rem',
    background: 'var(--ms-white)',
    borderBottom: '1px solid var(--ms-line)',
    color: 'var(--ms-muted)',
    fontSize: '0.82rem',
    lineHeight: 1.7,
  },
  heroSplit: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
    minHeight: 'min(78vh, 720px)',
  },
  heroBrand: {
    position: 'relative',
    overflow: 'hidden',
    color: '#fff',
    minHeight: 420,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    animation: 'msFade 0.5s ease both',
  },
  heroBrandImg: {
    position: 'absolute',
    inset: 0,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    opacity: 1,
  },
  heroBrandShade: {
    position: 'absolute',
    inset: 0,
    background:
      'linear-gradient(135deg, rgba(37,99,235,0.45) 0%, rgba(59,130,246,0.40) 50%, rgba(37,99,235,0.55) 100%)',
  },
  heroBrandContent: {
    position: 'relative',
    zIndex: 1,
    padding: 'clamp(2rem, 5vw, 3.5rem)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    minHeight: '100%',
  },
  logo: {
    fontWeight: 800,
    fontSize: '1.05rem',
    marginBottom: '1.4rem',
    opacity: 0.95,
  },
  heroH1: {
    fontSize: 'clamp(1.7rem, 4vw, 2.5rem)',
    fontWeight: 800,
    lineHeight: 1.35,
    marginBottom: '0.9rem',
    maxWidth: '14em',
  },
  heroLead: {
    fontSize: '1rem',
    lineHeight: 1.8,
    opacity: 0.92,
    marginBottom: '1.6rem',
    maxWidth: '34em',
  },
  heroBtns: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: '2rem',
  },
  btnWhite: {
    background: '#fff',
    color: '#1d4ed8',
    textDecoration: 'none',
    fontWeight: 800,
    padding: '0.8rem 1.3rem',
    borderRadius: 10,
    fontSize: '0.92rem',
  },
  btnGhost: {
    background: 'transparent',
    color: '#fff',
    textDecoration: 'none',
    fontWeight: 700,
    padding: '0.8rem 1.3rem',
    borderRadius: 10,
    fontSize: '0.92rem',
    border: '1px solid rgba(255,255,255,0.55)',
  },
  heroCopy: {
    marginTop: 'auto',
    fontSize: '0.78rem',
    opacity: 0.75,
  },
  heroPanel: {
    background: 'var(--ms-bg)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 'clamp(1.5rem, 4vw, 2.5rem)',
  },
  heroCard: {
    width: 'min(420px, 100%)',
    background: 'var(--ms-white)',
    border: '1px solid var(--ms-line)',
    borderRadius: 16,
    padding: '1.5rem',
    boxShadow: 'var(--shadow)',
    animation: 'msRise 0.45s ease both',
  },
  cardTitle: {
    fontSize: '1.25rem',
    fontWeight: 800,
    marginBottom: 6,
  },
  cardSub: {
    color: 'var(--ms-muted)',
    fontSize: '0.88rem',
    marginBottom: '1.2rem',
    lineHeight: 1.6,
  },
  formRow: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  label: {
    fontSize: '0.8rem',
    color: 'var(--ms-muted)',
    fontWeight: 600,
  },
  input: {
    width: '100%',
    padding: '0.8rem 0.95rem',
    borderRadius: 10,
    border: '1px solid var(--ms-line)',
    background: '#fff',
    fontSize: '0.95rem',
    direction: 'rtl',
  },
  btnPrimary: {
    width: '100%',
    marginTop: 6,
    padding: '0.85rem 1rem',
    border: 'none',
    borderRadius: 10,
    background: 'var(--ms-blue)',
    color: '#fff',
    fontWeight: 800,
    fontSize: '0.95rem',
    cursor: 'pointer',
  },
  btnDisabled: {
    background: '#cbd5e1',
    color: '#64748b',
    cursor: 'not-allowed',
  },
  error: {
    marginTop: 10,
    color: 'var(--ms-danger)',
    fontSize: '0.85rem',
    fontWeight: 600,
  },
  resultList: {
    marginTop: 14,
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  resultItem: {
    display: 'flex',
    gap: 12,
    alignItems: 'center',
    padding: '0.85rem',
    borderRadius: 12,
    background: 'var(--ms-blue-pale)',
    border: '1px solid #dbeafe',
  },
  queueBadge: {
    minWidth: 78,
    textAlign: 'center',
    background: 'var(--ms-blue)',
    color: '#fff',
    borderRadius: 10,
    padding: '0.45rem 0.5rem',
    fontSize: '0.72rem',
  },
  resultMeta: {
    flex: 1,
    fontSize: '0.88rem',
    lineHeight: 1.7,
    fontWeight: 700,
  },
  metaLabel: {
    color: 'var(--ms-muted)',
    fontWeight: 600,
    marginLeft: 6,
  },
  muted: {
    color: 'var(--ms-muted)',
    fontWeight: 500,
    fontSize: '0.8rem',
  },
  wrap: {
    maxWidth: 980,
    margin: '0 auto',
    padding: 'clamp(2rem, 5vw, 3rem) clamp(1.1rem, 3vw, 1.5rem) 2.5rem',
  },
  sectionHead: { marginBottom: '1.25rem' },
  sectionTitle: {
    fontSize: 'clamp(1.35rem, 3vw, 1.7rem)',
    fontWeight: 800,
    marginBottom: 6,
  },
  sectionSub: {
    color: 'var(--ms-muted)',
    fontSize: '0.92rem',
  },
  windowNotice: {
    marginTop: 12,
    padding: '0.85rem 1rem',
    borderRadius: 12,
    background: '#eff6ff',
    border: '1px solid #bfdbfe',
    color: '#1e40af',
    fontSize: '0.88rem',
    lineHeight: 1.7,
    fontWeight: 600,
  },
  windowClosed: {
    background: '#fff7ed',
    borderColor: '#fed7aa',
    color: '#9a3412',
  },
  toolbar: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
    marginBottom: 16,
  },
  days: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    border: '1px solid var(--ms-line)',
    background: '#fff',
    color: 'var(--ms-muted)',
    borderRadius: 999,
    padding: '0.4rem 0.9rem',
    fontSize: '0.82rem',
    fontWeight: 700,
    cursor: 'pointer',
  },
  chipOn: {
    background: 'var(--ms-blue)',
    borderColor: 'var(--ms-blue)',
    color: '#fff',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
    gap: 14,
  },
  clinicCard: {
    background: '#fff',
    border: '1px solid var(--ms-line)',
    borderRadius: 16,
    padding: '1.15rem',
    boxShadow: 'var(--shadow)',
  },
  clinicTop: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  clinicName: {
    fontSize: '1.05rem',
    fontWeight: 800,
    marginBottom: 4,
  },
  clinicDoc: {
    color: 'var(--ms-muted)',
    fontSize: '0.85rem',
  },
  dayTag: {
    alignSelf: 'flex-start',
    background: 'var(--ms-blue-pale)',
    color: 'var(--ms-blue-dark)',
    fontSize: '0.75rem',
    fontWeight: 700,
  },
  barTrack: {
    height: 6,
    background: '#e2e8f0',
    borderRadius: 999,
    overflow: 'hidden',
    marginBottom: 12,
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
  },
  clinicBottom: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  empty: {
    textAlign: 'center',
    padding: '2.5rem',
    color: 'var(--ms-muted)',
    background: '#fff',
    borderRadius: 16,
    border: '1px solid var(--ms-line)',
  },
  skel: {
    background: '#e2e8f0',
    borderRadius: 8,
    animation: 'msPulse 1.3s ease-in-out infinite',
  },
  footer: {
    textAlign: 'center',
    padding: '1.5rem 1rem 2rem',
    color: 'var(--ms-muted)',
    fontSize: '0.82rem',
    borderTop: '1px solid var(--ms-line)',
    background: '#fff',
  },
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(15,23,42,0.55)',
    zIndex: 2000,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem',
    animation: 'msFade 0.2s ease',
  },
  success: {
    width: 'min(400px, 94vw)',
    background: '#fff',
    borderRadius: 16,
    padding: '1.5rem',
    textAlign: 'center',
    boxShadow: 'var(--shadow-lg)',
    animation: 'msRise 0.3s ease',
  },
  bigQueue: {
    background: 'var(--ms-blue)',
    color: '#fff',
    borderRadius: 14,
    padding: '1rem',
    marginBottom: 12,
  },
  successMeta: {
    textAlign: 'right',
    background: 'var(--ms-bg)',
    borderRadius: 12,
    padding: '0.85rem 1rem',
    marginBottom: 14,
    fontSize: '0.9rem',
    lineHeight: 1.9,
    fontWeight: 700,
  },
};
