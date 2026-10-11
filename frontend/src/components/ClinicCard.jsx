export default function ClinicCard({ clinic, onBook, onEdit, onToggle, onDelete }) {
  const pct = clinic.occupancy_percent || 0;
  const fillColor = pct >= 90 ? '#C73A2B' : pct >= 65 ? '#D97706' : '#1A6F8C';

  return (
    <div style={{
      background: clinic.active ? 'white' : '#F9FAFB',
      borderRadius: '14px', border: '1px solid #E4E7EC',
      padding: '1.2rem', boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
      opacity: clinic.active ? 1 : 0.72, transition: 'all 0.2s',
    }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
        <div>
          <div style={{ fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
            🏥 {clinic.name}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#475467', marginTop: 4, fontWeight: 500 }}>
            👨‍⚕️ {clinic.doctor}
          </div>
        </div>
        <span style={{
          fontSize: '0.7rem', padding: '0.2rem 0.7rem', borderRadius: 50,
          fontWeight: 600, background: clinic.active ? '#DCF2EF' : '#E4E7EC',
          color: clinic.active ? '#0B5E55' : '#475467',
        }}>
          {clinic.active ? 'نشطة' : 'معطّلة'}
        </span>
      </div>

      {/* Meta */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '0.75rem 0' }}>
        {[
          clinic.day,
          '8:30 – 3:30',
          `${clinic.duration} د/موعد`,
          `${clinic.slots} دور/يوم`,
        ].map((text, i) => (
          <span key={i} style={{
            fontSize: '0.72rem', color: '#5a6f6c',
            background: '#eef4f3', padding: '4px 8px', borderRadius: 4,
          }}>
            {text}
          </span>
        ))}
      </div>

      {/* Slots info */}
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: 6 }}>
        <span>الأدوار المتاحة: <strong>{clinic.free_slots}/{clinic.slots}</strong></span>
        <span style={{
          background: pct > 70 ? '#FAEEDA' : '#E1F0F5',
          color: pct > 70 ? '#D97706' : '#1A6F8C',
          padding: '2px 10px', borderRadius: 40, fontSize: '0.7rem',
        }}>
          {pct}% مشغول
        </span>
      </div>

      {/* Progress bar */}
      <div style={{ background: '#E4E7EC', height: 6, borderRadius: 8, marginBottom: '1rem', overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: fillColor, borderRadius: 8, transition: 'width 0.4s' }} />
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {clinic.active ? (
          <button
            onClick={() => onBook(clinic)}
            disabled={clinic.free_slots === 0}
            style={{
              padding: '0.4rem 0.9rem', borderRadius: 32, fontSize: '0.75rem', fontWeight: 500,
              background: clinic.free_slots === 0 ? '#E4E7EC' : '#0B5E55',
              color: clinic.free_slots === 0 ? '#475467' : 'white',
              border: 'none', cursor: clinic.free_slots === 0 ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', gap: 5,
            }}>
            📅 {clinic.free_slots === 0 ? 'مكتمل' : 'تسجيل دور'}
          </button>
        ) : (
          <span style={{ fontSize: '0.7rem', color: '#475467', padding: '4px 8px' }}>⚠️ العيادة معطلة</span>
        )}

        <Btn onClick={() => onEdit(clinic)}>✏️ تعديل</Btn>
        <Btn onClick={() => onToggle(clinic.id)}>
          {clinic.active ? '⏸ تعطيل' : '▶️ تفعيل'}
        </Btn>
        <Btn onClick={() => onDelete(clinic.id)} danger>🗑</Btn>
      </div>
    </div>
  );
}

function Btn({ onClick, children, danger }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '0.4rem 0.8rem', borderRadius: 32, fontSize: '0.75rem', fontWeight: 500,
        background: 'white', border: `1px solid ${danger ? '#FBCCC9' : '#D0D5DD'}`,
        color: danger ? '#C73A2B' : '#344054', cursor: 'pointer',
        display: 'flex', alignItems: 'center', gap: 4,
      }}>
      {children}
    </button>
  );
}
