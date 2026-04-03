import React from 'react';
import { FileText, Edit2, Download, CheckCircle, AlertCircle, Pill } from 'lucide-react';

interface Medication {
  name: string;
  dosage: string;
  frequency: string;
  status: string;
}

interface ClinicalData {
  soap?: {
    subjective: string;
    objective: string;
    assessment: string;
    plan: string;
  };
  medications?: Medication[];
  insights?: string[];
}

interface ClinicalSummaryViewerProps {
  data: ClinicalData | null;
  isLoading: boolean;
}

export function ClinicalSummaryViewer({ data, isLoading }: ClinicalSummaryViewerProps) {
  const [isEditing, setIsEditing] = React.useState(false);
  const [editableData, setEditableData] = React.useState<ClinicalData | null>(null);

  React.useEffect(() => {
    if (data) {
      setEditableData(JSON.parse(JSON.stringify(data)));
    } else {
      setEditableData(null);
      setIsEditing(false);
    }
  }, [data]);

  const handleExport = () => {
    if (!editableData) return;
    
    let textContent = "CLINICAL SUMMARY\n=================\n\n";
    
    if (editableData.soap) {
      textContent += "SOAP NOTES\n-----------------\n";
      textContent += `SUBJECTIVE:\n${editableData.soap.subjective}\n\n`;
      textContent += `OBJECTIVE:\n${editableData.soap.objective}\n\n`;
      textContent += `ASSESSMENT:\n${editableData.soap.assessment}\n\n`;
      textContent += `PLAN:\n${editableData.soap.plan}\n\n`;
    }
    
    if (editableData.medications && editableData.medications.length > 0) {
      textContent += "MEDICATIONS\n-----------------\n";
      editableData.medications.forEach(m => {
        textContent += `- ${m.name} ${m.dosage} (${m.frequency}) [${m.status}]\n`;
      });
      textContent += "\n";
    }
    
    if (editableData.insights && editableData.insights.length > 0) {
      textContent += "CLINICAL INSIGHTS\n-----------------\n";
      editableData.insights.forEach(i => {
        textContent += `- ${i}\n`;
      });
      textContent += "\n";
    }

    const blob = new Blob([textContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Clinical_Summary_${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  
  if (isLoading) {
    return (
      <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <div className="card-title">
          <LoaderSkeleton />
          Generating Clinical Documentation...
        </div>
        <div className="mt-4">
          <div className="skeleton" style={{ width: '100%' }}></div>
          <div className="skeleton" style={{ width: '80%' }}></div>
          <div className="skeleton" style={{ width: '90%' }}></div>
          <br/>
          <div className="skeleton" style={{ width: '70%' }}></div>
          <div className="skeleton" style={{ width: '100%' }}></div>
          <div className="skeleton" style={{ width: '60%' }}></div>
        </div>
      </div>
    );
  }

  if (!editableData) {
    return (
      <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center', alignItems: 'center', color: 'var(--color-text-muted)' }}>
        <FileText size={48} opacity={0.2} style={{ marginBottom: '1rem' }} />
        <p>No documentation generated yet.</p>
        <p style={{ fontSize: '0.875rem' }}>Record an interaction to begin.</p>
      </div>
    );
  }

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="flex-row justify-between mb-4">
        <div className="card-title" style={{ margin: 0 }}>
          <FileText className="brand-icon" size={20} />
          Clinical Summary
        </div>
        <div className="flex-row gap-2">
          {isEditing ? (
            <button className="btn btn-outline" style={{ padding: '0.375rem 0.75rem', borderColor: 'var(--color-success)', color: 'var(--color-success)' }} onClick={() => setIsEditing(false)}>
              <CheckCircle size={14} /> Save
            </button>
          ) : (
            <button className="btn btn-outline" style={{ padding: '0.375rem 0.75rem' }} onClick={() => setIsEditing(true)}>
              <Edit2 size={14} /> Edit
            </button>
          )}
          <button className="btn btn-primary" style={{ padding: '0.375rem 0.75rem' }} onClick={handleExport}>
            <Download size={14} /> Export
          </button>
        </div>
      </div>

      <div style={{ overflowY: 'auto', paddingRight: '0.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        
        {/* SOAP Notes */}
        {editableData.soap && (
          <div>
            <div className="soap-section">
              <div className="soap-title">Subjective</div>
              {isEditing ? (
                <textarea 
                  value={editableData.soap.subjective} 
                  onChange={(e) => setEditableData({...editableData, soap: {...editableData.soap!, subjective: e.target.value}})}
                  style={{ width: '100%', minHeight: '60px', padding: '0.5rem', fontFamily: 'inherit', borderRadius: '4px', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-bg-main)' }}
                />
              ) : (
                <p>{editableData.soap.subjective}</p>
              )}
            </div>
            <div className="soap-section">
              <div className="soap-title">Objective</div>
              {isEditing ? (
                <textarea 
                  value={editableData.soap.objective} 
                  onChange={(e) => setEditableData({...editableData, soap: {...editableData.soap!, objective: e.target.value}})}
                  style={{ width: '100%', minHeight: '60px', padding: '0.5rem', fontFamily: 'inherit', borderRadius: '4px', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-bg-main)' }}
                />
              ) : (
                <p>{editableData.soap.objective}</p>
              )}
            </div>
            <div className="soap-section">
              <div className="soap-title">Assessment</div>
              {isEditing ? (
                <textarea 
                  value={editableData.soap.assessment} 
                  onChange={(e) => setEditableData({...editableData, soap: {...editableData.soap!, assessment: e.target.value}})}
                  style={{ width: '100%', minHeight: '60px', padding: '0.5rem', fontFamily: 'inherit', borderRadius: '4px', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-bg-main)' }}
                />
              ) : (
                <p>{editableData.soap.assessment}</p>
              )}
            </div>
            <div className="soap-section" style={{ backgroundColor: 'var(--color-bg-main)', border: '1px solid var(--color-border)' }}>
              <div className="soap-title">Plan</div>
              {isEditing ? (
                <textarea 
                  value={editableData.soap.plan} 
                  onChange={(e) => setEditableData({...editableData, soap: {...editableData.soap!, plan: e.target.value}})}
                  style={{ width: '100%', minHeight: '80px', padding: '0.5rem', fontFamily: 'inherit', borderRadius: '4px', border: '1px solid var(--color-border)', backgroundColor: '#fff' }}
                />
              ) : (
                <p>{editableData.soap.plan}</p>
              )}
            </div>
          </div>
        )}

        {/* Medications */}
        {editableData.medications && editableData.medications.length > 0 && (
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <Pill size={16} color="var(--color-primary)" />
              Extracted Medications
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {editableData.medications.map((med, idx) => (
                <div key={idx} className="tag" style={{ borderLeft: `3px solid ${med.status === 'prescribed' ? 'var(--color-success)' : 'var(--color-warning)'}` }}>
                  <strong>{med.name}</strong> &nbsp;{med.dosage} ({med.frequency})
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Clinical Insights */}
        {editableData.insights && editableData.insights.length > 0 && (
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <AlertCircle size={16} color="var(--color-warning)" />
              Clinical Insights & Flags
            </h3>
            <ul style={{ listStyleType: 'none', padding: 0, margin: 0 }}>
              {editableData.insights.map((insight, idx) => (
                <li key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                  <CheckCircle size={14} color="var(--color-success)" style={{ marginTop: '0.2rem', minWidth: '14px' }} />
                  <span>{insight}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function LoaderSkeleton() {
  return (
    <div style={{ animation: 'spin 2s linear infinite', marginRight: '0.5rem' }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="brand-icon">
        <line x1="12" y1="2" x2="12" y2="6"></line>
        <line x1="12" y1="18" x2="12" y2="22"></line>
        <line x1="4.93" y1="4.93" x2="7.76" y2="7.76"></line>
        <line x1="16.24" y1="16.24" x2="19.07" y2="19.07"></line>
        <line x1="2" y1="12" x2="6" y2="12"></line>
        <line x1="18" y1="12" x2="22" y2="12"></line>
        <line x1="4.93" y1="19.07" x2="7.76" y2="16.24"></line>
        <line x1="16.24" y1="7.76" x2="19.07" y2="4.93"></line>
      </svg>
      <style>{`
        @keyframes spin { 100% { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
