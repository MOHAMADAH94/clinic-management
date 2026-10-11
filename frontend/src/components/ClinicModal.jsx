import { useState, useEffect } from 'react';

const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

const defaultForm = { name: '', doctor: '', day: 'الأحد', slots: 20, duration: 20, start_time: '08:30' };

export default function ClinicModal({ isOpen, onClose, onSave, clinic }) {
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (clinic) {
      setForm({
        name: clinic.name,
        doctor: clinic.doctor,
        day: clinic.day,
        slots: clinic.slots,
        duration: clinic.duration,
        start_time: clinic.start_time || '08:30',
      });
    } else {
      setForm(defaultForm);
    }
    setErrors({});
  }, [clinic, isOpen]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'مطلوب';
    if (!form.doctor.trim()) e.doctor = 'مطلوب';
    if (!form.slots || Number(form.slots) < 1) e.slots = 'يجب أن يكون 1 على الأقل';
    if (!form.duration || Number(form.duration) < 5) e.duration = 'الحد الأدنى 5 دقائق';
    return e;
  };

  const handleSave = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setSaving(true);
    try {
      await onSave({
        ...form,
        slots: Number(form.slots),
        duration: Number(form.duration),
        start_time: form.start_time || '08:30',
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

  if (!isOpen) return null;

  return (
    <div onClick={e => e.target === e.currentTarget && onClose()} style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)',
      backdropFilter: 'blur(3px)', zIndex: 1000,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{
        background: 'white', borderRadius: 28, width: 'min(460px, 94vw)',
        padding: '1.6rem', boxShadow: '0 25px 50px rgba(0,0,0,0.2)',
        border: '1px solid #E4E7EC',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
            {clinic ? '✏️ تعديل بيانات العيادة' : '🏥 إضافة عيادة جديدة'}
          </h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: '#475467' }}>✕</button>
        </div>

        <Field label="اسم العيادة / التخصص" error={errors.name}>
          <input value={form.name} onChange={e => set('name', e.target.value)} placeholder="مثال: عيادة الجهاز الهضمي" style={inputStyle(errors.name)} />
        </Field>

        <Field label="اسم الطبيب المسؤول" error={errors.doctor}>
          <input value={form.doctor} onChange={e => set('doctor', e.target.value)} placeholder="د. أحمد المنصور" style={inputStyle(errors.doctor)} />
        </Field>

        <Field label="يوم العمل الأسبوعي">
          <select value={form.day} onChange={e => set('day', e.target.value)} style={inputStyle()}>
            {DAYS.map(d => <option key={d}>{d}</option>)}
          </select>
        </Field>

        <p style={{
          fontSize: '0.75rem', color: '#475467', background: '#F2F4F7',
          borderRadius: 10, padding: '0.65rem 0.8rem', marginBottom: '0.9rem', lineHeight: 1.6,
        }}>
          الدوام العام: <strong>8:30 ص – 3:30 م</strong> · الاستراحة: <strong>12:00 – 1:30 م</strong>
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>
          <Field label="عدد المواعيد اليومية" error={errors.slots}>
            <input type="number" value={form.slots} onChange={e => set('slots', e.target.value)}
              min={1} max={200} placeholder="مثال: 30" style={inputStyle(errors.slots)} />
          </Field>
          <Field label="مدة الموعد (دقيقة)" error={errors.duration}>
            <input type="number" value={form.duration} onChange={e => set('duration', e.target.value)}
              min={5} max={120} placeholder="مثال: 15" style={inputStyle(errors.duration)} />
          </Field>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: '1.25rem', borderTop: '1px solid #F2F4F7', paddingTop: '1.25rem' }}>
          <button onClick={onClose} style={{ ...btnBase, background: 'white', border: '1px solid #D0D5DD', color: '#344054' }}>إلغاء</button>
          <button onClick={handleSave} disabled={saving} style={{ ...btnBase, background: '#0B5E55', color: 'white', border: 'none', opacity: saving ? 0.7 : 1 }}>
            {saving ? '⏳ جاري الحفظ...' : '✅ حفظ'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children, error }) {
  return (
    <div style={{ marginBottom: '0.9rem' }}>
      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#344054', display: 'block', marginBottom: 5 }}>{label}</label>
      {children}
      {error && <span style={{ fontSize: '0.7rem', color: '#C73A2B', marginTop: 3 }}>{error}</span>}
    </div>
  );
}

const inputStyle = (err) => ({
  width: '100%', padding: '0.6rem 0.8rem', borderRadius: 12,
  border: `1px solid ${err ? '#C73A2B' : '#D0D5DD'}`,
  fontFamily: 'inherit', fontSize: '0.85rem', background: 'white',
  outline: 'none', direction: 'rtl',
});

const btnBase = {
  padding: '0.5rem 1.2rem', borderRadius: 32, fontSize: '0.85rem',
  fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit',
};
