import React, { useState, useEffect } from 'react';

interface ReservationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ReservationModal: React.FC<ReservationModalProps> = ({ isOpen, onClose }) => {
  const [selectedEdition, setSelectedEdition] = useState('midnight-black');
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    city: '',
  });

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Request Acquisition"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 200,
        backgroundColor: 'rgba(0, 0, 0, 0.88)',
        backdropFilter: 'blur(16px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
        overflowY: 'auto',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '540px',
          backgroundColor: '#0A0A0A',
          border: '1px solid rgba(255, 255, 255, 0.15)',
          borderRadius: '4px',
          padding: 'clamp(2rem, 4vw, 3rem)',
          position: 'relative',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.95)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '1.5rem',
            right: '1.5rem',
            background: 'none',
            border: 'none',
            color: '#888888',
            fontSize: '1.25rem',
            cursor: 'pointer',
            padding: '0.5rem',
            lineHeight: 1,
          }}
          aria-label="Close"
        >
          ✕
        </button>

        {!submitted ? (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.5rem' }}>
              <span className="dot-record" />
              <span className="micro-label" style={{ color: '#FF5A1F' }}>
                PRIORITY ALLOCATION // 001 OF 150
              </span>
            </div>

            <h3
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '2.5rem',
                letterSpacing: '0.04em',
                color: '#FFFFFF',
                margin: '0 0 0.5rem 0',
                lineHeight: 1,
              }}
            >
              REQUEST ACQUISITION
            </h3>

            <p
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: '0.85rem',
                lineHeight: 1.5,
                color: '#888888',
                marginBottom: '2rem',
              }}
            >
              Secure build slot allocation for the Black Yamaha MT-15 Dark Edition. A concierge specialist will confirm delivery coordinates.
            </p>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Edition selector */}
              <div>
                <label className="micro-label" style={{ display: 'block', marginBottom: '0.5rem', color: '#666666' }}>
                  SPECIFICATION TIER
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <button
                    type="button"
                    onClick={() => setSelectedEdition('midnight-black')}
                    style={{
                      padding: '0.75rem',
                      borderRadius: '2px',
                      border: selectedEdition === 'midnight-black' ? '1px solid #FF5A1F' : '1px solid rgba(255, 255, 255, 0.1)',
                      background: selectedEdition === 'midnight-black' ? 'rgba(255, 90, 31, 0.1)' : 'rgba(20, 20, 20, 0.5)',
                      color: selectedEdition === 'midnight-black' ? '#FFFFFF' : '#888888',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.7rem',
                      letterSpacing: '0.12em',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ fontWeight: 600 }}>MIDNIGHT MATTE</div>
                    <div style={{ fontSize: '0.6rem', color: '#FF5A1F', marginTop: '0.2rem' }}>ALLOCATION OPEN</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedEdition('dark-stealth')}
                    style={{
                      padding: '0.75rem',
                      borderRadius: '2px',
                      border: selectedEdition === 'dark-stealth' ? '1px solid #FF5A1F' : '1px solid rgba(255, 255, 255, 0.1)',
                      background: selectedEdition === 'dark-stealth' ? 'rgba(255, 90, 31, 0.1)' : 'rgba(20, 20, 20, 0.5)',
                      color: selectedEdition === 'dark-stealth' ? '#FFFFFF' : '#888888',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.7rem',
                      letterSpacing: '0.12em',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ fontWeight: 600 }}>STEALTH METALLIC</div>
                    <div style={{ fontSize: '0.6rem', color: '#888888', marginTop: '0.2rem' }}>FINAL SLOTS</div>
                  </button>
                </div>
              </div>

              {/* Input: Full Name */}
              <div>
                <label className="micro-label" style={{ display: 'block', marginBottom: '0.4rem', color: '#666666' }}>
                  PILOT NAME
                </label>
                <input
                  type="text"
                  required
                  placeholder="KENJI TAKAHASHI"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.85rem 1rem',
                    background: 'rgba(255, 255, 255, 0.04)',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '2px',
                    color: '#FFFFFF',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.85rem',
                    outline: 'none',
                  }}
                />
              </div>

              {/* Input: Email */}
              <div>
                <label className="micro-label" style={{ display: 'block', marginBottom: '0.4rem', color: '#666666' }}>
                  COMMUNICATION ADDRESS
                </label>
                <input
                  type="email"
                  required
                  placeholder="PILOT@OFFICIAL.COM"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.85rem 1rem',
                    background: 'rgba(255, 255, 255, 0.04)',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '2px',
                    color: '#FFFFFF',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.85rem',
                    outline: 'none',
                  }}
                />
              </div>

              {/* Input: Phone & City */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
                <div>
                  <label className="micro-label" style={{ display: 'block', marginBottom: '0.4rem', color: '#666666' }}>
                    DIRECT TELEPHONE
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+1 (555) 019-2831"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.85rem 1rem',
                      background: 'rgba(255, 255, 255, 0.04)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      borderRadius: '2px',
                      color: '#FFFFFF',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.85rem',
                      outline: 'none',
                    }}
                  />
                </div>
                <div>
                  <label className="micro-label" style={{ display: 'block', marginBottom: '0.4rem', color: '#666666' }}>
                    DELIVERY CITY
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="TOKYO / LOS ANGELES"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.85rem 1rem',
                      background: 'rgba(255, 255, 255, 0.04)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      borderRadius: '2px',
                      color: '#FFFFFF',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.85rem',
                      outline: 'none',
                    }}
                  />
                </div>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                className="btn-vanta-orange"
                style={{
                  marginTop: '1rem',
                  padding: '1rem',
                  width: '100%',
                  fontSize: '0.85rem',
                }}
              >
                CONFIRM ALLOCATION REQUEST
              </button>
            </form>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
            <div
              style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                background: 'rgba(255, 90, 31, 0.15)',
                border: '1px solid #FF5A1F',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1.5rem auto',
                color: '#FF5A1F',
                fontSize: '1.5rem',
              }}
            >
              ✓
            </div>

            <div className="micro-label" style={{ color: '#FF5A1F', marginBottom: '0.5rem' }}>
              TRANSMISSION RECEIVED // ALLOCATION #015
            </div>

            <h3
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '2.5rem',
                color: '#FFFFFF',
                marginBottom: '1rem',
              }}
            >
              ACQUISITION LOGGED.
            </h3>

            <p
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: '0.9rem',
                color: '#888888',
                lineHeight: 1.6,
                maxWidth: '400px',
                margin: '0 auto 2rem auto',
              }}
            >
              Thank you, {formData.name || 'Pilot'}. Your allocation dossier has been dispatched to Yamaha Special Operations. Expect encrypted communication within 24 hours.
            </p>

            <button onClick={onClose} className="btn-vanta" style={{ margin: '0 auto' }}>
              RETURN TO MACHINE
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

