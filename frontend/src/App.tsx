import React, { useState } from 'react';
import { Activity, LogOut } from 'lucide-react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AudioRecorder } from './components/AudioRecorder';
import { ClinicalSummaryViewer } from './components/ClinicalSummaryViewer';
import { Login } from './auth/Login';
import { Signup } from './auth/Signup';
import { useAuth } from './auth/AuthContext';

function Dashboard() {
  const { token, logout } = useAuth();
  const [transcription, setTranscription] = useState<string>('');
  const [clinicalData, setClinicalData] = useState<any | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const handleTranscription = async (text: string) => {
    setTranscription(text);
    setIsProcessing(true);
    
    try {
      // Pass the text to our backend to generate SOAP notes
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
      const response = await fetch(`${API_URL}/api/summarize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ text }),
      });

      if (!response.ok) {
        if(response.status === 401) {
            logout();
            return;
        }
        throw new Error('Summary generation failed');
      }

      const data = await response.json();
      setClinicalData(data);
    } catch (error) {
      console.error(error);
      alert('Failed to generate clinical summary. Make sure the backend is running.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="app-container">
      <header className="app-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Activity className="brand-icon" size={28} />
          <h1 className="brand-title">MediNarrate</h1>
        </div>
        <button onClick={logout} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderColor: 'var(--color-border)', color: 'var(--color-text-main)' }}>
          <LogOut size={16} /> Sign out
        </button>
      </header>

      <main className="app-main">
        {/* Left Column: Input */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <AudioRecorder 
            onTranscription={handleTranscription} 
            isProcessing={isProcessing} 
            setIsProcessing={setIsProcessing} 
          />
          
          {transcription && (
            <div className="card">
              <div className="card-title" style={{ fontSize: '1rem', color: 'var(--color-text-muted)' }}>
                Raw Transcription
              </div>
              <p style={{ fontSize: '0.875rem', fontStyle: 'italic', color: 'var(--color-text-main)', backgroundColor: 'var(--color-bg-main)', padding: '0.75rem', borderRadius: 'var(--radius-md)' }}>
                "{transcription}"
              </p>
            </div>
          )}
        </section>

        {/* Right Column: Output */}
        <section>
          <ClinicalSummaryViewer 
            data={clinicalData} 
            isLoading={isProcessing && !clinicalData} 
          />
        </section>
      </main>
    </div>
  );
}

// Protected Route Wrapper
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route 
        path="/dashboard" 
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        } 
      />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;
