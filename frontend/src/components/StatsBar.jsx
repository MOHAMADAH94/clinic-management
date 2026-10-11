export default function StatsBar({ stats, loading }) {
  const items = [
    { label: 'إجمالي التخصصات', value: stats?.total_clinics ?? '-', color: '#1D2939' },
    { label: 'عيادات نشطة', value: stats?.active_clinics ?? '-', color: '#0B5E55' },
    { label: 'أدوار متاحة', value: stats?.total_available_slots ?? '-', color: '#1A6F8C' },
    { label: 'حجوزات مسجلة', value: stats?.total_bookings ?? '-', color: '#D9712C' },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '1rem', marginBottom: '2rem' }}>
      {items.map((item, i) => (
        <div key={i} style={{
          background: 'white', borderRadius: '20px', padding: '1rem 1.2rem',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)', border: '1px solid #E4E7EC',
          opacity: loading ? 0.6 : 1, transition: 'opacity 0.3s',
        }}>
          <div style={{ fontSize: '1.9rem', fontWeight: 700, color: item.color, lineHeight: 1.2 }}>
            {item.value}
          </div>
          <div style={{ fontSize: '0.75rem', fontWeight: 500, color: '#475467', marginTop: '6px' }}>
            {item.label}
          </div>
        </div>
      ))}
    </div>
  );
}
