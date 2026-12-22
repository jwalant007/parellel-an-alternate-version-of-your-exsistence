import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { EventChoice, UnexpectedEvent } from '../types/game';
import { getEventCategoryColor, getEventCategoryLabel } from '../core/eventEngine';

interface EventModalProps {
  event: UnexpectedEvent;
  onChoose: (choice: EventChoice) => void;
}

export const EventModal: React.FC<EventModalProps> = ({ event, onChoose }) => {
  const [outcome, setOutcome] = useState<string | null>(null);
  const [chosen, setChosen] = useState<EventChoice | null>(null);
  const color = getEventCategoryColor(event.category);

  const pick = (c: EventChoice) => {
    setChosen(c);
    setOutcome(c.outcome);
  };

  return (
    <div className="modal-backdrop">
      <div className="glass animate-in" style={{ maxWidth: 560, width: '100%', padding: 28, borderColor: `${color}66` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <span className="badge" style={{ color, borderColor: `${color}55` }}>
            <Sparkles size={11} /> {getEventCategoryLabel(event.category)}
          </span>
        </div>
        <h3 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: 10 }}>{event.title}</h3>
        <p style={{ fontSize: '0.94rem', color: '#cbd5e1', lineHeight: 1.6, marginBottom: 18 }}>
          {outcome ?? event.description}
        </p>

        {!outcome ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {event.choices.map((c) => (
              <button
                key={c.id}
                className="btn-secondary"
                onClick={() => pick(c)}
                style={{ justifyContent: 'space-between', textAlign: 'left', padding: '12px 16px' }}
              >
                <span style={{ fontWeight: 500 }}>{c.label}</span>
                {c.butterflyTag && <span className="badge" style={{ color: '#fde68a' }}>Ripple</span>}
              </button>
            ))}
          </div>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn-primary" onClick={() => chosen && onChoose(chosen)}>
              Continue
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
