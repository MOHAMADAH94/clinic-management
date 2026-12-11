export default function StatsBar({ stats, loading }) {
  const items = [
    { label: 'إجمالي التخصصات', value: stats?.total_clinics ?? '-', color: '#0f172a' },
    { label: 'عيادات نشطة', value: stats?.active_clinics ?? '-', color: '#2563eb' },
    { label: 'أدوار متاحة', value: stats?.total_available_slots ?? '-', color: '#1d4ed8' },
    { label: 'حجوزات مسجلة', value: stats?.total_bookings ?? '-', color: '#3b82f6' },
  ];

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
      gap: '0.9rem',
      marginBottom: '1.5rem',
    }}>
      {items.map((item, i) => (
        <div key={i} style={{
          background: '#fff',
          borderRadius: 14,
          padding: '1rem 1.1rem',
          boxShadow: '0 10px 30px rgba(15,23,42,0.06)',
          border: '1px solid #e2e8f0',
          opacity: loading ? 0.6 : 1,
        }}>
          <div style={{ fontSize: '1.7rem', fontWeight: 800, color: item.color, lineHeight: 1.2 }}>
            {item.value}
          </div>
          <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748b', marginTop: 6 }}>
            {item.label}
          </div>
        </div>
      ))}
    </div>
  );
}
