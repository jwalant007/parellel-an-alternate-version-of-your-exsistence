import React, { useState } from 'react';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { CustomLifeDraft, ScenarioDefinition, WorldTheme } from '../types/game';
import { buildCustomScenario, DEFAULT_CUSTOM_DRAFT } from '../data/scenarios/customBuilder';

interface CustomLifeCreatorProps {
  onBack: () => void;
  onCreate: (scenario: ScenarioDefinition) => void;
}

const TRAITS = ['Curious', 'Creative', 'Ambitious', 'Loyal', 'Empathetic', 'Disciplined', 'Bold', 'Calm'];

export const CustomLifeCreator: React.FC<CustomLifeCreatorProps> = ({ onBack, onCreate }) => {
  const [draft, setDraft] = useState<CustomLifeDraft>({ ...DEFAULT_CUSTOM_DRAFT });

  const toggleTrait = (t: string) => {
    setDraft((prev) => {
      const has = prev.personality.includes(t);
      if (has) return { ...prev, personality: prev.personality.filter((x) => x !== t) };
      if (prev.personality.length >= 4) return prev;
      return { ...prev, personality: [...prev.personality, t] };
    });
  };

  return (
    <div className="menu-bg" style={{ padding: '28px 20px' }}>
      <div className="glass animate-in" style={{ maxWidth: 880, margin: '0 auto', padding: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <button className="btn-secondary" onClick={onBack}>
            <ArrowLeft size={16} /> Back
          </button>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.72rem', letterSpacing: '0.12em', color: '#c4b5fd', fontWeight: 700 }}>
              STRUCTURED SCENARIO BUILDER
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Custom Life Creator</h2>
          </div>
          <button className="btn-primary" onClick={() => onCreate(buildCustomScenario(draft))}>
            <Sparkles size={16} /> Create Scenario
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.78rem', color: '#cbd5e1' }}>
            Scenario Title
            <input value={draft.scenarioTitle} onChange={(e) => setDraft({ ...draft, scenarioTitle: e.target.value })} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.78rem', color: '#cbd5e1' }}>
            Subtitle
            <input value={draft.scenarioSubtitle} onChange={(e) => setDraft({ ...draft, scenarioSubtitle: e.target.value })} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.78rem', color: '#cbd5e1' }}>
            Starting Name
            <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.78rem', color: '#cbd5e1' }}>
            Starting Age
            <input type="number" min={15} max={75} value={draft.age} onChange={(e) => setDraft({ ...draft, age: Number(e.target.value) || 22 })} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.78rem', color: '#cbd5e1' }}>
            Country
            <input value={draft.country} onChange={(e) => setDraft({ ...draft, country: e.target.value })} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.78rem', color: '#cbd5e1' }}>
            City
            <input value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.78rem', color: '#cbd5e1' }}>
            Education
            <input value={draft.education} onChange={(e) => setDraft({ ...draft, education: e.target.value })} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.78rem', color: '#cbd5e1' }}>
            Career / Path
            <input value={draft.career} onChange={(e) => setDraft({ ...draft, career: e.target.value })} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.78rem', color: '#cbd5e1' }}>
            Financial Background
            <select value={draft.financialBackground} onChange={(e) => setDraft({ ...draft, financialBackground: e.target.value as CustomLifeDraft['financialBackground'] })}>
              <option value="modest">Modest ($180)</option>
              <option value="middle">Middle ($520)</option>
              <option value="comfortable">Comfortable ($1,150)</option>
              <option value="wealthy">Wealthy ($2,800)</option>
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.78rem', color: '#cbd5e1' }}>
            Starting Relationships
            <select value={draft.startingRelationship} onChange={(e) => setDraft({ ...draft, startingRelationship: e.target.value as CustomLifeDraft['startingRelationship'] })}>
              <option value="solo">Starting Solo</option>
              <option value="best_friend">Close Best Friend</option>
              <option value="supportive_family">Supportive Network</option>
              <option value="rival_colleague">Ambitious Rival</option>
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.78rem', color: '#cbd5e1' }}>
            Difficulty / Lifestyle Pace
            <select value={draft.difficulty} onChange={(e) => setDraft({ ...draft, difficulty: e.target.value as CustomLifeDraft['difficulty'] })}>
              <option value="relaxed">Relaxed</option>
              <option value="balanced">Balanced</option>
              <option value="challenging">Challenging</option>
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.78rem', color: '#cbd5e1' }}>
            World Aesthetic
            <select value={draft.worldTheme} onChange={(e) => setDraft({ ...draft, worldTheme: e.target.value as WorldTheme })}>
              <option value="custom-city">Modern City District</option>
              <option value="spain-academy">Mediterranean Coastal Town</option>
              <option value="university-quad">University Quad</option>
              <option value="suburban-school">Autumn Suburban Town</option>
            </select>
          </label>
        </div>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.78rem', color: '#cbd5e1', marginTop: 14 }}>
          Family Background
          <input value={draft.familyBackground} onChange={(e) => setDraft({ ...draft, familyBackground: e.target.value })} />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.78rem', color: '#cbd5e1', marginTop: 12 }}>
          Personal Ambition
          <input value={draft.ambition} onChange={(e) => setDraft({ ...draft, ambition: e.target.value })} />
        </label>

        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: 8 }}>Personality Traits</div>
          <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
            {TRAITS.map((t) => (
              <button
                key={t}
                className={`btn-chip ${draft.personality.includes(t) ? 'active' : ''}`}
                onClick={() => toggleTrait(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
