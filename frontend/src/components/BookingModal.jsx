import { useState, useEffect, useRef } from 'react';
import { compressIdPhoto } from '../utils/compressImage';

const EMPTY_FORM = {
  patient_id: '',
  patient_name: '',
  mother_name: '',
  date_of_birth: '',
  place_of_birth: '',
  gender: '',
  marital_status: '',
  phone: '',
};

export default function BookingModal({ isOpen, onClose, onBook, clinic, bookingClosed, closedMessage }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [idPhoto, setIdPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen && clinic) {
      setForm(EMPTY_FORM);
      setIdPhoto(null);
      setPhotoPreview('');
      setErrors({});
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }, [isOpen, clinic]);

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const isFull = clinic && clinic.free_slots === 0;

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setIdPhoto(null);
      if (photoPreview) URL.revokeObjectURL(photoPreview);
      setPhotoPreview('');
      return;
    }
    if (!file.type.startsWith('image/')) {
      setErrors(prev => ({ ...prev, id_photo: 'يرجى اختيار صورة فقط' }));
      return;
    }
    try {
      const compressed = await compressIdPhoto(file);
      const finalFile = compressed || file;
      if (photoPreview) URL.revokeObjectURL(photoPreview);
      setIdPhoto(finalFile);
      setPhotoPreview(URL.createObjectURL(finalFile));
      setErrors(prev => {
        const next = { ...prev };
        delete next.id_photo;
        return next;
      });
    } catch {
      setErrors(prev => ({ ...prev, id_photo: 'تعذّر معالجة الصورة' }));
    }
  };

  const clearPhoto = () => {
    setIdPhoto(null);
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoPreview('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleBook = async () => {
    const e = {};
    if (!form.patient_name.trim()) e.patient_name = 'مطلوب';
    if (!form.mother_name.trim()) e.mother_name = 'مطلوب';
    if (!form.date_of_birth) e.date_of_birth = 'مطلوب';
    if (!form.place_of_birth.trim()) e.place_of_birth = 'مطلوب';
    if (!form.gender) e.gender = 'مطلوب';
    if (!form.marital_status) e.marital_status = 'مطلوب';
    if (!form.phone.trim()) e.phone = 'مطلوب';
    if (!idPhoto) e.id_photo = 'صورة الهوية مطلوبة';
    if (bookingClosed) {
      setErrors({
        clinic: closedMessage || 'الحجز مغلق حالياً. يمكن التسجيل يومياً من 6:00 مساءً حتى 10:00 مساءً بتوقيت سوريا.',
      });
      return;
    }
    if (Object.keys(e).length) { setErrors(e); return; }

    setSaving(true);
    try {
      await onBook({
        clinic: clinic.id,
        patient_id: form.patient_id.trim(),
        patient_name: form.patient_name.trim(),
        mother_name: form.mother_name.trim(),
        date_of_birth: form.date_of_birth,
        place_of_birth: form.place_of_birth.trim(),
        gender: form.gender,
        marital_status: form.marital_status,
        phone: form.phone.trim(),
        id_photo: idPhoto || undefined,
      });
      onClose();
    } catch (err) {
      const data = err.response?.data;
      if (data) {
        const mapped = {};
        Object.entries(data).forEach(([k, v]) => {
          mapped[k] = Array.isArray(v) ? v[0] : v;
        });
        setErrors(mapped);
      }
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen || !clinic) return null;

  return (
    <div
      onClick={e => e.target === e.currentTarget && onClose()}
      style={styles.backdrop}
      role="dialog"
      aria-modal="true"
    >
      <div style={styles.panel}>
        <div style={styles.head}>
          <div>
            <p style={styles.eyebrow}>المشفى الوطني — أعزاز</p>
            <h2 style={styles.title}>تسجيل دور — العيادات الخارجية</h2>
            <p style={styles.sub}>{clinic.name} — {clinic.doctor}</p>
          </div>
          <button type="button" onClick={onClose} style={styles.close} aria-label="إغلاق">×</button>
        </div>

        <div style={styles.note}>
          الدوام: 8:30 ص – 3:30 م · الاستراحة: 12:00 – 1:30 م
          <br />
          يُمنح رقم الدور تلقائياً بعد إتمام التسجيل
        </div>

        {bookingClosed ? (
          <p style={styles.fullMsg}>
            {closedMessage || 'الحجز مغلق حالياً. يمكن التسجيل يومياً من الساعة 6:00 مساءً حتى 10:00 مساءً بتوقيت سوريا.'}
          </p>
        ) : isFull ? (
          <p style={styles.fullMsg}>اكتملت أرقام الدور لهذه العيادة اليوم.</p>
        ) : (
          <div style={styles.formBlock}>
            <div style={styles.integrity}>
              <strong style={styles.integrityTitle}>تنويه هام</strong>
              <p style={styles.integrityText}>
                يرجى إدخال بياناتكم الحقيقية والصحيحة فقط. أي عبث أو تسجيل وهمي يحرم مريضاً آخر
                من دوره ويضرّ بمن هم بحاجة فعلية للخدمة. تعاونكم مسؤولية مشتركة نحو مرضى
                المشفى الوطني في أعزاز.
              </p>
            </div>

            <p style={styles.formLabel}>بيانات المريض</p>

            <Field label="الرقم الوطني (اختياري)" error={errors.patient_id}>
              <input value={form.patient_id} onChange={e => set('patient_id', e.target.value)}
                placeholder="اختياري" style={inputStyle(errors.patient_id)} />
            </Field>

            <Field label="الاسم الثلاثي" error={errors.patient_name}>
              <input value={form.patient_name} onChange={e => set('patient_name', e.target.value)}
                placeholder="الاسم الأول والأب والعائلة" style={inputStyle(errors.patient_name)} />
            </Field>

            <Field label="اسم الأم" error={errors.mother_name}>
              <input value={form.mother_name} onChange={e => set('mother_name', e.target.value)}
                placeholder="اسم الأم" style={inputStyle(errors.mother_name)} />
            </Field>

            <div style={styles.grid2}>
              <Field label="تاريخ الولادة" error={errors.date_of_birth}>
                <input type="date" value={form.date_of_birth} onChange={e => set('date_of_birth', e.target.value)}
                  style={inputStyle(errors.date_of_birth)} />
              </Field>
              <Field label="مكان الولادة" error={errors.place_of_birth}>
                <input value={form.place_of_birth} onChange={e => set('place_of_birth', e.target.value)}
                  placeholder="مدينة / محافظة" style={inputStyle(errors.place_of_birth)} />
              </Field>
            </div>

            <div style={styles.grid2}>
              <Field label="الجنس" error={errors.gender}>
                <select value={form.gender} onChange={e => set('gender', e.target.value)}
                  style={inputStyle(errors.gender)}>
                  <option value="">اختر الجنس</option>
                  <option value="ذكر">ذكر</option>
                  <option value="أنثى">أنثى</option>
                </select>
              </Field>
              <Field label="الحالة الاجتماعية" error={errors.marital_status}>
                <select value={form.marital_status} onChange={e => set('marital_status', e.target.value)}
                  style={inputStyle(errors.marital_status)}>
                  <option value="">اختر الحالة</option>
                  <option value="أعزب">أعزب</option>
                  <option value="متزوج">متزوج</option>
                  <option value="مطلق">مطلق</option>
                  <option value="أرمل">أرمل</option>
                </select>
              </Field>
            </div>

            <Field label="رقم الهاتف" error={errors.phone}>
              <input value={form.phone} onChange={e => set('phone', e.target.value)}
                placeholder="09xxxxxxxx" style={inputStyle(errors.phone)} />
            </Field>

            <div style={{ marginBottom: '0.85rem' }}>
              <label style={styles.fieldLabel}>
                صورة الهوية — من الاستوديو
              </label>
              <p style={styles.photoHint}>
                مطلوبة لإتمام التسجيل. اختر صورة من الاستوديو أو المعرض (تُضغط تلقائياً قبل الرفع).
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                style={styles.fileInput}
              />
              {photoPreview && (
                <div style={styles.previewWrap}>
                  <img src={photoPreview} alt="معاينة الهوية" style={styles.preview} />
                  <button type="button" onClick={clearPhoto} style={styles.clearPhoto}>
                    إزالة الصورة
                  </button>
                </div>
              )}
              {errors.id_photo && (
                <span style={styles.err}>
                  {Array.isArray(errors.id_photo) ? errors.id_photo[0] : errors.id_photo}
                </span>
              )}
            </div>

            {errors.clinic && <p style={styles.err}>{errors.clinic}</p>}
          </div>
        )}

        <div style={styles.actions}>
          <button type="button" onClick={onClose} style={styles.btnGhost}>إلغاء</button>
          <button
            type="button"
            onClick={handleBook}
            disabled={saving || isFull || bookingClosed}
            style={{
              ...styles.btnPrimary,
              opacity: (saving || isFull || bookingClosed) ? 0.65 : 1,
            }}
          >
            {saving ? 'جاري التسجيل...' : 'تأكيد والحصول على رقم الدور'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children, error }) {
  return (
    <div style={{ marginBottom: '0.85rem' }}>
      <label style={styles.fieldLabel}>{label}</label>
      {children}
      {error && <span style={styles.err}>{Array.isArray(error) ? error[0] : error}</span>}
    </div>
  );
}

const inputStyle = (err) => ({
  width: '100%',
  padding: '0.6rem 0.85rem',
  borderRadius: 6,
  border: `1px solid ${err ? 'var(--nh-danger)' : 'var(--nh-line)'}`,
  fontFamily: 'inherit',
  fontSize: '0.9rem',
  background: 'var(--nh-cloud)',
  direction: 'rtl',
  color: 'var(--nh-ink)',
});

const styles = {
  backdrop: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(16,36,40,0.55)',
    zIndex: 1000,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem',
    animation: 'nhFade 0.2s ease',
  },
  panel: {
    background: 'var(--nh-cloud)',
    borderRadius: 12,
    width: 'min(560px, 96vw)',
    padding: '1.4rem',
    border: '1px solid var(--nh-line)',
    maxHeight: '92vh',
    overflowY: 'auto',
    animation: 'nhRise 0.3s ease',
    fontFamily: 'var(--font-body)',
    direction: 'rtl',
  },
  head: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: '1rem',
  },
  eyebrow: {
    fontFamily: 'var(--font-display)',
    fontSize: '1.05rem',
    color: 'var(--nh-teal)',
    marginBottom: 4,
  },
  title: {
    fontSize: '1.05rem',
    fontWeight: 700,
    color: 'var(--nh-ink)',
  },
  sub: {
    fontSize: '0.82rem',
    color: 'var(--nh-muted)',
    marginTop: 4,
  },
  close: {
    background: 'none',
    border: 'none',
    fontSize: '1.5rem',
    lineHeight: 1,
    cursor: 'pointer',
    color: 'var(--nh-muted)',
  },
  note: {
    background: 'var(--nh-paper)',
    border: '1px solid var(--nh-line)',
    borderRadius: 8,
    padding: '0.75rem 0.9rem',
    marginBottom: '1rem',
    fontSize: '0.78rem',
    color: 'var(--nh-teal)',
    lineHeight: 1.7,
  },
  fullMsg: {
    textAlign: 'center',
    color: 'var(--nh-danger)',
    padding: '1rem',
    fontSize: '0.9rem',
    background: '#f8eaea',
    borderRadius: 8,
    marginBottom: '1rem',
  },
  formBlock: {
    background: 'var(--nh-paper)',
    borderRadius: 8,
    padding: '1rem',
    marginBottom: '1rem',
    border: '1px solid var(--nh-line)',
  },
  integrity: {
    background: '#f7f1e8',
    border: '1px solid #e2d3b8',
    borderRadius: 6,
    padding: '0.75rem 0.85rem',
    marginBottom: '1rem',
  },
  integrityTitle: {
    display: 'block',
    fontSize: '0.82rem',
    color: '#7a5c28',
    marginBottom: 6,
  },
  integrityText: {
    fontSize: '0.78rem',
    color: '#5c4a2e',
    lineHeight: 1.75,
    margin: 0,
  },
  formLabel: {
    fontSize: '0.8rem',
    fontWeight: 700,
    color: 'var(--nh-ink)',
    marginBottom: '0.85rem',
  },
  fieldLabel: {
    fontSize: '0.75rem',
    fontWeight: 600,
    color: 'var(--nh-ink)',
    display: 'block',
    marginBottom: 5,
  },
  photoHint: {
    fontSize: '0.72rem',
    color: 'var(--nh-muted)',
    marginBottom: 8,
    lineHeight: 1.6,
  },
  fileInput: {
    width: '100%',
    fontSize: '0.85rem',
    direction: 'rtl',
  },
  previewWrap: {
    marginTop: 10,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 8,
  },
  preview: {
    maxWidth: '100%',
    maxHeight: 160,
    borderRadius: 6,
    border: '1px solid var(--nh-line)',
    objectFit: 'cover',
  },
  clearPhoto: {
    padding: '0.35rem 0.75rem',
    borderRadius: 4,
    border: '1px solid var(--nh-line)',
    background: 'transparent',
    color: 'var(--nh-danger)',
    fontSize: '0.78rem',
    cursor: 'pointer',
    fontFamily: 'inherit',
  },
  grid2: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '0.8rem',
  },
  err: {
    fontSize: '0.72rem',
    color: 'var(--nh-danger)',
    display: 'block',
    marginTop: 4,
  },
  actions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: 8,
    borderTop: '1px solid var(--nh-line)',
    paddingTop: '1rem',
    flexWrap: 'wrap',
  },
  btnGhost: {
    padding: '0.55rem 1.1rem',
    borderRadius: 6,
    background: 'transparent',
    border: '1px solid var(--nh-line)',
    color: 'var(--nh-ink)',
    fontWeight: 600,
    cursor: 'pointer',
    fontSize: '0.88rem',
  },
  btnPrimary: {
    padding: '0.55rem 1.1rem',
    borderRadius: 6,
    background: 'var(--nh-teal)',
    border: 'none',
    color: '#f4faf8',
    fontWeight: 700,
    cursor: 'pointer',
    fontSize: '0.88rem',
  },
};
