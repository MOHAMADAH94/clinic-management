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
  const { toast, showToast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await clinicApi.list({ active: 'true', search });
      setClinics(res.data);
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

  return (
    <div style={styles.page}>
      {/* ── Hero ── */}
      <header style={styles.hero}>
        <div
          style={{
            ...styles.heroMedia,
            backgroundImage: `url(${HERO_IMG})`,
          }}
          aria-hidden="true"
        />
        <div style={styles.heroShade} aria-hidden="true" />
        <div style={styles.heroContent}>
          <p style={styles.brandMark}>المشفى الوطني — أعزاز</p>
          <h1 style={styles.brandTitle}>العيادات الخارجية</h1>
          <p style={styles.brandLead}>
            سجّل بياناتك واحصل على رقم دورك في عيادات المشفى بكل سهولة.
          </p>
          <a href="#clinics" style={styles.heroCta}>
            اختر عيادتك
          </a>
        </div>
      </header>

      {/* ── Clinics ── */}
      <section id="clinics" style={styles.section}>
        <div style={styles.sectionHead}>
          <h2 style={styles.sectionTitle}>العيادات المتاحة</h2>

        </div>

        <div style={styles.toolbar}>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="ابحث باسم العيادة أو الطبيب..."
            style={styles.search}
          />
          <div style={styles.dayRow} role="group" aria-label="تصفية حسب اليوم">
            {[['all', 'الكل'], ...DAYS.map(d => [d, d])].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setDayFilter(key)}
                style={{
                  ...styles.dayBtn,
                  ...(dayFilter === key ? styles.dayBtnActive : null),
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
          <div style={styles.empty}>
            <p style={styles.emptyTitle}>لا توجد عيادات مطابقة</p>
            <p style={styles.emptySub}>جرّب يوماً آخر أو غيّر كلمة البحث.</p>
          </div>
        ) : (
          <div style={styles.list}>
            {filtered.map((c, i) => (
              <UserClinicRow
                key={c.id}
                clinic={c}
                index={i}
                onBook={() => setBookModal({ open: true, clinic: c })}
              />
            ))}
          </div>
        )}
      </section>

      <footer style={styles.footer}>
        <strong style={styles.footerBrand}>المشفى الوطني في أعزاز</strong>
        <span style={styles.footerSep}>·</span>
        <span>نظام حجز العيادات الخارجية </span><br></br>
        <span> تم تطوير هذا النظام بواسطة المهندس محمد أحمد حمدان برجاء الدعاء لي ولوالديّ </span>
      </footer>

      <BookingModal
        isOpen={bookModal.open}
        onClose={() => setBookModal({ open: false, clinic: null })}
        onBook={handleBook}
        clinic={bookModal.clinic}
      />

      {successBooking && (
        <SuccessOverlay booking={successBooking} onClose={() => setSuccessBooking(null)} />
      )}

      <Toast toast={toast} />
    </div>
  );
}

function UserClinicRow({ clinic, index, onBook }) {
  const full = clinic.free_slots === 0;
  const pct = clinic.occupancy_percent || 0;

  return (
    <article
      style={{
        ...styles.row,
        animation: `nhRise 0.45s ease ${Math.min(index * 0.05, 0.35)}s both`,
      }}
    >
      <div style={styles.rowMain}>
        <div>
          <h3 style={styles.rowTitle}>{clinic.name}</h3>
          <p style={styles.rowDoctor}>{clinic.doctor}</p>
        </div>
        <div style={styles.rowMeta}>
          <span>{clinic.day}</span>
          <span style={styles.dot}>·</span>
          <span style={{ color: full ? 'var(--nh-danger)' : 'var(--nh-teal)', fontWeight: 600 }}>
            {full ? 'مكتمل' : `نسبة الامتلاء ${pct}%`}
          </span>
        </div>
        <div style={styles.barTrack} aria-hidden="true">
          <div
            style={{
              ...styles.barFill,
              width: `${pct}%`,
              background: pct >= 90 ? 'var(--nh-danger)' : pct >= 65 ? 'var(--nh-warn)' : 'var(--nh-teal)',
            }}
          />
        </div>
      </div>
      <button
        type="button"
        onClick={onBook}
        disabled={full}
        style={{
          ...styles.rowBtn,
          ...(full ? styles.rowBtnDisabled : null),
        }}
      >
        {full ? 'الأدوار مكتملة' : 'احصل على رقم دور'}
      </button>
    </article>
  );
}

function LoadingList() {
  return (
    <div style={styles.list}>
      {[1, 2, 3, 4].map(i => (
        <div key={i} style={{ ...styles.row, minHeight: 108 }}>
          <div style={{ flex: 1 }}>
            <div style={{ ...styles.skel, width: '42%', height: 18, marginBottom: 10 }} />
            <div style={{ ...styles.skel, width: '28%', height: 12, marginBottom: 14 }} />
            <div style={{ ...styles.skel, width: '100%', height: 4 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function SuccessOverlay({ booking, onClose }) {
  return (
    <div style={styles.overlay} role="dialog" aria-modal="true">
      <div style={styles.successCard}>
        <p style={styles.successEyebrow}>المشفى الوطني — أعزاز</p>
        <h2 style={styles.successTitle}>تم تسجيل دورك</h2>
        <p style={styles.successLead}>احتفظ برقم الدور وانتظر النداء حسب الترتيب.</p>

        {booking.queueNumber != null && (
          <div style={styles.queueBox}>
            <span style={styles.queueLabel}>رقم الدور</span>
            <span style={styles.queueNum}>{booking.queueNumber}</span>
          </div>
        )}

        <p style={styles.wish}>تمنياتنا لكم بالشفاء العاجل إن شاء الله</p>

        <dl style={styles.successMeta}>
          {[
            ['المريض', booking.patientName],
            ['العيادة', booking.clinicName],
            ['الطبيب', booking.doctor],
          ].map(([k, v]) => (
            <div key={k} style={styles.successRow}>
              <dt style={styles.successDt}>{k}</dt>
              <dd style={styles.successDd}>{v}</dd>
            </div>
          ))}
        </dl>

        <button type="button" onClick={onClose} style={styles.successBtn}>
          تسجيل دور آخر
        </button>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: 'var(--nh-paper)',
    fontFamily: 'var(--font-body)',
    direction: 'rtl',
    color: 'var(--nh-ink)',
  },
  hero: {
    position: 'relative',
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'flex-end',
    overflow: 'hidden',
  },
  heroMedia: {
    position: 'absolute',
    inset: 0,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    transform: 'scale(1.02)',
    animation: 'nhFade 1.2s ease both',
  },
  heroShade: {
    position: 'absolute',
    inset: 0,
    background:
      'linear-gradient(180deg, rgba(11,53,50,0.35) 0%, rgba(11,53,50,0.55) 42%, rgba(16,36,40,0.92) 100%), radial-gradient(120% 80% at 70% 10%, rgba(45,122,112,0.25), transparent 55%)',
  },
  heroContent: {
    position: 'relative',
    zIndex: 1,
    width: '100%',
    maxWidth: 760,
    padding: 'clamp(2rem, 6vw, 4.5rem) clamp(1.25rem, 4vw, 3rem) clamp(3rem, 8vw, 5rem)',
    color: '#f4faf8',
    animation: 'nhRise 0.8s ease 0.15s both',
  },
  brandMark: {
    fontFamily: 'var(--font-display)',
    fontSize: 'clamp(1.7rem, 4.5vw, 2.6rem)',
    fontWeight: 700,
    lineHeight: 1.25,
    marginBottom: '0.35rem',
    letterSpacing: '0.02em',
  },
  brandTitle: {
    fontFamily: 'var(--font-body)',
    fontSize: 'clamp(1.05rem, 2.4vw, 1.35rem)',
    fontWeight: 600,
    color: '#cfe4df',
    marginBottom: '0.85rem',
  },
  brandLead: {
    fontSize: 'clamp(0.95rem, 2vw, 1.05rem)',
    lineHeight: 1.7,
    maxWidth: '34em',
    color: 'rgba(244,250,248,0.88)',
    marginBottom: '1.6rem',
  },
  heroCta: {
    display: 'inline-block',
    padding: '0.85rem 1.6rem',
    background: '#f4faf8',
    color: 'var(--nh-deep)',
    textDecoration: 'none',
    fontWeight: 700,
    fontSize: '0.95rem',
    borderRadius: 4,
    transition: 'transform 0.2s ease, background 0.2s ease',
  },
  section: {
    maxWidth: 880,
    margin: '0 auto',
    padding: 'clamp(2.5rem, 6vw, 4rem) clamp(1.25rem, 4vw, 2rem) 3rem',
  },
  sectionHead: {
    marginBottom: '1.75rem',
    animation: 'nhRise 0.55s ease both',
  },
  sectionTitle: {
    fontFamily: 'var(--font-display)',
    fontSize: 'clamp(1.6rem, 3vw, 2rem)',
    fontWeight: 700,
    color: 'var(--nh-deep)',
    marginBottom: 8,
  },
  sectionSub: {
    fontSize: '0.92rem',
    color: 'var(--nh-muted)',
    lineHeight: 1.7,
    maxWidth: '40em',
  },
  toolbar: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.9rem',
    marginBottom: '1.5rem',
  },
  search: {
    width: '100%',
    padding: '0.85rem 1rem',
    border: '1px solid var(--nh-line)',
    borderRadius: 6,
    background: 'var(--nh-cloud)',
    fontSize: '0.95rem',
    direction: 'rtl',
  },
  dayRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
  },
  dayBtn: {
    padding: '0.4rem 0.85rem',
    border: '1px solid var(--nh-line)',
    background: 'transparent',
    color: 'var(--nh-muted)',
    borderRadius: 4,
    fontSize: '0.82rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  dayBtnActive: {
    background: 'var(--nh-deep)',
    borderColor: 'var(--nh-deep)',
    color: '#f4faf8',
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  row: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '1rem',
    padding: '1.15rem 1.2rem',
    background: 'var(--nh-cloud)',
    border: '1px solid var(--nh-line)',
    borderRadius: 8,
    transition: 'border-color 0.2s ease, transform 0.2s ease',
  },
  rowMain: {
    flex: '1 1 220px',
    minWidth: 0,
  },
  rowTitle: {
    fontSize: '1.05rem',
    fontWeight: 700,
    color: 'var(--nh-ink)',
    marginBottom: 4,
  },
  rowDoctor: {
    fontSize: '0.85rem',
    color: 'var(--nh-muted)',
    marginBottom: 10,
  },
  rowMeta: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
    fontSize: '0.78rem',
    color: 'var(--nh-muted)',
    marginBottom: 10,
  },
  dot: { opacity: 0.5 },
  barTrack: {
    height: 3,
    background: 'var(--nh-mist)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    transition: 'width 0.5s ease',
  },
  rowBtn: {
    flex: '0 0 auto',
    padding: '0.7rem 1.15rem',
    border: 'none',
    borderRadius: 4,
    background: 'var(--nh-teal)',
    color: '#f4faf8',
    fontWeight: 700,
    fontSize: '0.88rem',
    cursor: 'pointer',
  },
  rowBtnDisabled: {
    background: 'var(--nh-mist)',
    color: 'var(--nh-muted)',
    cursor: 'not-allowed',
  },
  empty: {
    textAlign: 'center',
    padding: '3.5rem 1rem',
    color: 'var(--nh-muted)',
  },
  emptyTitle: {
    fontSize: '1.05rem',
    fontWeight: 600,
    color: 'var(--nh-ink)',
    marginBottom: 6,
  },
  emptySub: { fontSize: '0.88rem' },
  skel: {
    background: 'var(--nh-mist)',
    borderRadius: 4,
    animation: 'nhPulse 1.4s ease-in-out infinite',
  },
  footer: {
    textAlign: 'center',
    padding: '2rem 1rem 2.5rem',
    fontSize: '0.82rem',
    color: 'var(--nh-muted)',
    borderTop: '1px solid var(--nh-line)',
    background: 'linear-gradient(180deg, transparent, rgba(220,232,230,0.55))',
  },
  footerBrand: {
    fontFamily: 'var(--font-display)',
    fontSize: '1rem',
    color: 'var(--nh-deep)',
    fontWeight: 700,
  },
  footerSep: { margin: '0 0.45rem' },
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(16,36,40,0.62)',
    zIndex: 2000,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem',
    animation: 'nhFade 0.25s ease',
  },
  successCard: {
    background: 'var(--nh-cloud)',
    borderRadius: 12,
    padding: '2rem 1.6rem',
    width: 'min(420px, 94vw)',
    textAlign: 'center',
    border: '1px solid var(--nh-line)',
    animation: 'nhRise 0.35s ease',
  },
  successEyebrow: {
    fontFamily: 'var(--font-display)',
    fontSize: '1.15rem',
    color: 'var(--nh-teal)',
    marginBottom: 8,
  },
  successTitle: {
    fontSize: '1.35rem',
    fontWeight: 700,
    marginBottom: 6,
  },
  successLead: {
    fontSize: '0.88rem',
    color: 'var(--nh-muted)',
    marginBottom: '1.25rem',
    lineHeight: 1.6,
  },
  queueBox: {
    background: 'var(--nh-deep)',
    color: '#f4faf8',
    borderRadius: 8,
    padding: '1rem',
    marginBottom: '1rem',
  },
  queueLabel: {
    display: 'block',
    fontSize: '0.8rem',
    opacity: 0.85,
    marginBottom: 4,
  },
  queueNum: {
    fontSize: '2.5rem',
    fontWeight: 700,
    letterSpacing: '0.04em',
    fontFamily: 'var(--font-display)',
  },
  wish: {
    fontFamily: 'var(--font-display)',
    fontSize: '1.15rem',
    color: 'var(--nh-teal)',
    marginBottom: '1.25rem',
    lineHeight: 1.6,
  },
  successMeta: {
    textAlign: 'right',
    marginBottom: '1.35rem',
    background: 'var(--nh-paper)',
    borderRadius: 8,
    padding: '0.85rem 1rem',
  },
  successRow: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: 12,
    padding: '0.4rem 0',
    borderBottom: '1px solid var(--nh-line)',
    fontSize: '0.88rem',
  },
  successDt: { color: 'var(--nh-muted)' },
  successDd: { fontWeight: 600, margin: 0 },
  successBtn: {
    width: '100%',
    padding: '0.8rem',
    border: 'none',
    borderRadius: 6,
    background: 'var(--nh-teal)',
    color: '#f4faf8',
    fontWeight: 700,
    fontSize: '0.95rem',
    cursor: 'pointer',
  },
};
