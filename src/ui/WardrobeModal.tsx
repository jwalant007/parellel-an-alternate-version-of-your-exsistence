import React, { useState } from 'react';
import { Check, Shirt, ShoppingBag, X } from 'lucide-react';
import { GameState } from '../types/game';
import { evaluateOutfitForWeather, WARDROBE_CATALOG } from '../data/wardrobe';
import { formatMoney } from '../core/progressionEngine';

interface WardrobeModalProps {
  state: GameState;
  onEquipOrBuy: (id: string) => void;
  onClose: () => void;
}

export const WardrobeModal: React.FC<WardrobeModalProps> = ({ state, onEquipOrBuy, onClose }) => {
  const [slotFilter, setSlotFilter] = useState<'all' | 'top' | 'bottom' | 'shoe' | 'accessory'>('all');
  const fit = evaluateOutfitForWeather(state.player.topId, state.player.shoeId, state.clock.weather);
  const items = slotFilter === 'all' ? WARDROBE_CATALOG : WARDROBE_CATALOG.filter((i) => i.slot === slotFilter);

  return (
    <div className="modal-backdrop">
      <div className="glass animate-in" style={{ maxWidth: 760, width: '100%', maxHeight: '84vh', display: 'flex', flexDirection: 'column', padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Shirt size={20} color="#f59e0b" /> Wardrobe & Boutique
            </h3>
            <div style={{ fontSize: '0.8rem', color: fit.good ? '#4ade80' : '#fbbf24', marginTop: 3 }}>
              Weather: {state.clock.weather} — {fit.tip}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontFamily: 'var(--font-mono)', color: '#4ade80', fontWeight: 600 }}>{formatMoney(state.stats.finances)}</span>
            <button className="btn-secondary" onClick={onClose} style={{ padding: 8 }}><X size={16} /></button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 7, marginBottom: 14 }}>
          {(['all', 'top', 'bottom', 'shoe', 'accessory'] as const).map((slot) => (
            <button key={slot} className={`btn-chip ${slotFilter === slot ? 'active' : ''}`} onClick={() => setSlotFilter(slot)}>
              {slot}
            </button>
          ))}
        </div>

        <div className="scroll-y" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 10 }}>
          {items.map((item) => {
            const owned = state.ownedClothingIds.includes(item.id);
            const equipped =
              state.player.topId === item.id ||
              state.player.bottomId === item.id ||
              state.player.shoeId === item.id ||
              (item.slot === 'accessory' && item.id.endsWith(state.player.accessory));

            return (
              <div
                key={item.id}
                style={{
                  background: 'var(--bg-card)',
                  border: `1px solid ${equipped ? '#f59e0b' : 'var(--border)'}`,
                  borderRadius: 12,
                  padding: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ width: 22, height: 22, borderRadius: 6, background: item.color, border: '1px solid rgba(255,255,255,0.25)' }} />
                  <span className="badge">{item.slot}</span>
                </div>
                <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{item.name}</div>
                <div style={{ fontSize: '0.73rem', color: '#94a3b8', flex: 1 }}>{item.description}</div>
                <div style={{ fontSize: '0.68rem', color: '#64748b' }}>
                  +{item.confidenceBonus} Conf • {item.style.join(', ')}
                </div>
                <button
                  className={equipped ? 'btn-secondary' : owned ? 'btn-secondary' : 'btn-primary'}
                  style={{ padding: '7px 10px', fontSize: '0.78rem', marginTop: 4 }}
                  onClick={() => onEquipOrBuy(item.id)}
                >
                  {equipped ? <><Check size={13} /> Equipped</> : owned ? 'Wear' : <><ShoppingBag size={13} /> Buy {formatMoney(item.price)}</>}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
