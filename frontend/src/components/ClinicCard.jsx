export default function ClinicCard({ clinic, onBook, onEdit, onToggle, onDelete }) {
  const pct = clinic.occupancy_percent || 0;
  const fillColor = pct >= 90 ? '#dc2626' : pct >= 65 ? '#d97706' : '#2563eb';

  return (
    <div style={{
      background: clinic.active ? '#fff' : '#f8fafc',
      borderRadius: 16,
      border: '1px solid #e2e8f0',
      padding: '1.15rem',
      boxShadow: '0 10px 30px rgba(15,23,42,0.06)',
      opacity: clinic.active ? 1 : 0.78,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem', gap: 10 }}>
        <div>
          <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#0f172a' }}>
            {clinic.name}
          </div>
          <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: 4, fontWeight: 600 }}>
            اسم الطبيب: {clinic.doctor}
          </div>
        </div>
        <span style={{
          fontSize: '0.72rem', padding: '0.25rem 0.7rem', borderRadius: 999,
          fontWeight: 700,
          background: clinic.active ? '#eff6ff' : '#e2e8f0',
          color: clinic.active ? '#1d4ed8' : '#64748b',
        }}>
          {clinic.active ? 'نشطة' : 'معطّلة'}
        </span>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '0.75rem 0' }}>
        {[
          clinic.day,
          '8:30 – 3:30',
          `${clinic.duration} د/موعد`,
          `${clinic.slots} دور/يوم`,
        ].map((text, i) => (
          <span key={i} style={{
            fontSize: '0.72rem', color: '#475569',
            background: '#eff6ff', padding: '4px 10px', borderRadius: 999, fontWeight: 600,
          }}>
            {text}
          </span>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 6, color: '#64748b' }}>
        <span>الأدوار المتاحة: <strong style={{ color: '#0f172a' }}>{clinic.free_slots}/{clinic.slots}</strong></span>
        <span style={{
          background: pct > 70 ? '#fff7ed' : '#eff6ff',
          color: pct > 70 ? '#c2410c' : '#1d4ed8',
          padding: '2px 10px', borderRadius: 999, fontSize: '0.72rem', fontWeight: 700,
        }}>
          {pct}% مشغول
        </span>
      </div>

      <div style={{ background: '#e2e8f0', height: 6, borderRadius: 999, marginBottom: '1rem', overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: fillColor, borderRadius: 999, transition: 'width 0.4s' }} />
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {clinic.active ? (
          <button
            onClick={() => onBook(clinic)}
            disabled={clinic.free_slots === 0}
            style={{
              padding: '0.45rem 0.95rem', borderRadius: 10, fontSize: '0.78rem', fontWeight: 700,
              background: clinic.free_slots === 0 ? '#e2e8f0' : '#2563eb',
              color: clinic.free_slots === 0 ? '#64748b' : '#fff',
              border: 'none', cursor: clinic.free_slots === 0 ? 'not-allowed' : 'pointer',
              fontFamily: 'inherit',
            }}
          >
            {clinic.free_slots === 0 ? 'مكتمل' : 'تسجيل دور'}
          </button>
        ) : (
          <span style={{ fontSize: '0.75rem', color: '#64748b', padding: '4px 8px' }}>العيادة معطّلة</span>
        )}

        <Btn onClick={() => onEdit(clinic)}>تعديل</Btn>
        <Btn onClick={() => onToggle(clinic.id)}>
          {clinic.active ? 'تعطيل' : 'تفعيل'}
        </Btn>
        <Btn onClick={() => onDelete(clinic.id)} danger>حذف</Btn>
      </div>
    </div>
  );
}

function Btn({ onClick, children, danger, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        padding: '0.45rem 0.85rem', borderRadius: 10, fontSize: '0.75rem', fontWeight: 700,
        background: '#fff',
        border: `1px solid ${danger ? '#fecaca' : '#e2e8f0'}`,
        color: danger ? '#dc2626' : '#334155',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.45 : 1,
        fontFamily: 'inherit',
      }}
    >
      {children}
    </button>
  );
}
