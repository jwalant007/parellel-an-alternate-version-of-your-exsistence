import React from 'react';
import { Heart } from 'lucide-react';

interface RomanceSceneModalProps {
  title: string;
  text: string;
  npcName: string;
  stageLabel: string;
  onClose: () => void;
}

export const RomanceSceneModal: React.FC<RomanceSceneModalProps> = ({
  title,
  text,
  npcName,
  stageLabel,
  onClose,
}) => (
  <div className="modal-backdrop" style={{ background: 'rgba(15, 7, 18, 0.78)' }}>
    <div
      className="glass animate-in"
      style={{
        maxWidth: 540,
        width: '100%',
        padding: 34,
        textAlign: 'center',
        borderColor: 'rgba(236, 72, 153, 0.4)',
        background: 'linear-gradient(160deg, rgba(45, 16, 40, 0.88), rgba(11, 18, 32, 0.92))',
      }}
    >
      <div
        style={{
          width: 58,
          height: 58,
          borderRadius: '50%',
          margin: '0 auto 16px',
          background: 'rgba(236, 72, 153, 0.2)',
          border: '1px solid rgba(236, 72, 153, 0.5)',
          display: 'grid',
          placeItems: 'center',
          animation: 'pulseRing 2.4s infinite',
        }}
      >
        <Heart size={26} color="#f472b6" fill="#f472b6" />
      </div>
      <div className="badge" style={{ color: '#f9a8d4', borderColor: 'rgba(236,72,153,0.4)', marginBottom: 10 }}>
        {npcName} • {stageLabel}
      </div>
      <h3 style={{ fontSize: '1.45rem', fontWeight: 700, marginBottom: 12 }}>{title}</h3>
      <p style={{ fontSize: '1rem', lineHeight: 1.7, color: '#e2e8f0', fontStyle: 'italic', marginBottom: 24 }}>
        {text}
      </p>
      <button className="btn-primary" onClick={onClose} style={{ background: 'linear-gradient(135deg, #ec4899, #f59e0b)', color: '#0b1120' }}>
        Continue Your Story
      </button>
    </div>
  </div>
);
