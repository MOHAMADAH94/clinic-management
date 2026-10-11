import { useState, useCallback } from 'react';

export function useToast() {
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => setToast(null), 3000);
  }, []);

  return { toast, showToast };
}

export function Toast({ toast }) {
  if (!toast) return null;
  const colors = {
    success: '#0B5E55',
    error: '#C73A2B',
    warning: '#D97706',
  };
  return (
    <div style={{
      position: 'fixed', bottom: '1.5rem', left: '1.5rem',
      background: colors[toast.type] || colors.success,
      color: 'white', padding: '0.7rem 1.4rem',
      borderRadius: '50px', fontSize: '0.85rem', fontWeight: 500,
      zIndex: 2000, boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
      animation: 'fadeInUp 0.3s ease',
    }}>
      {toast.message}
    </div>
  );
}
