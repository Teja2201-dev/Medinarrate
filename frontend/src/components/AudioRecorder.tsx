import { useState, useRef, useEffect } from 'react';
import { Mic, Square, Loader2 } from 'lucide-react';

interface AudioRecorderProps {
  onTranscription: (text: string) => void;
  isProcessing: boolean;
  setIsProcessing: (processing: boolean) => void;
}

export function AudioRecorder({ onTranscription, isProcessing, setIsProcessing }: AudioRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const recognitionRef = useRef<any>(null);
  const finalTranscriptRef = useRef('');
  const timerRef = useRef<number | null>(null);

  // Fallback state for manual text entry
  const [manualText, setManualText] = useState('');
  const [isManualMode, setIsManualMode] = useState(false);

  useEffect(() => {
    if (isRecording) {
      timerRef.current = window.setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setRecordingTime(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const startRecording = () => {
    try {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRecognition) {
        alert('Speech Recognition is not supported in this browser. Please use Chrome or Edge.');
        setIsManualMode(true);
        return;
      }

      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognitionRef.current = recognition;
      finalTranscriptRef.current = '';

      recognition.onresult = (event: any) => {
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscriptRef.current += event.results[i][0].transcript + ' ';
          }
        }
      };

      recognition.onerror = (event: any) => {
        console.error("Speech recognition error:", event.error);
      };

      recognition.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Error starting speech recognition:', err);
      setIsManualMode(true);
    }
  };

  const stopRecording = () => {
    if (recognitionRef.current && isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
      setIsProcessing(true);
      
      // Allow the final recognition event to flush before sending
      setTimeout(() => {
        const transcript = finalTranscriptRef.current.trim();
        if (transcript) {
          onTranscription(transcript);
        } else {
          alert('No speech detected. Please try recording again, or use text mode.');
        }
        setIsProcessing(false);
      }, 1000);
    }
  };

  const handleManualSubmit = () => {
    if (!manualText.trim()) return;
    setIsProcessing(true);
    // Simulate slight delay then send immediately as transcribed text
    setTimeout(() => {
      onTranscription(manualText);
      setManualText('');
    }, 500);
  };

  return (
    <div className="card">
      <div className="card-title">
        <Mic className="brand-icon" size={20} />
        Record Patient Interaction
      </div>

      <div className="flex-row justify-between mb-2">
        <span style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
          Mode: {isManualMode ? 'Text Input' : 'Voice Recording'}
        </span>
        <button 
          className="btn btn-outline" 
          onClick={() => setIsManualMode(!isManualMode)}
          style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
          disabled={isRecording || isProcessing}
        >
          Switch to {isManualMode ? 'Voice' : 'Text'}
        </button>
      </div>

      {!isManualMode ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem', padding: '1rem 0' }}>
          <div style={{ fontSize: '2rem', fontFamily: 'monospace', fontWeight: 600, color: isRecording ? 'var(--color-danger)' : 'var(--color-text-main)' }}>
            {formatTime(recordingTime)}
          </div>
          
          {isRecording && <div className="recording-indicator" />}

          {isProcessing ? (
            <div className="flex-row gap-2" style={{ color: 'var(--color-primary)' }}>
              <Loader2 className="animate-spin" style={{ animation: 'spin 2s linear infinite' }} />
              <span>Transcribing audio...</span>
            </div>
          ) : (
            <div className="flex-row gap-4">
              {!isRecording ? (
                <button className="btn btn-primary" onClick={startRecording}>
                  <Mic size={18} /> Start Recording
                </button>
              ) : (
                <button className="btn btn-outline" style={{ borderColor: 'var(--color-danger)', color: 'var(--color-danger)' }} onClick={stopRecording}>
                  <Square size={18} fill="currentColor" /> Stop & Process
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <textarea
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            placeholder="Type or paste medical notes here..."
            disabled={isProcessing}
            style={{
              width: '100%',
              minHeight: '120px',
              padding: '0.75rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--color-border)',
              fontFamily: 'inherit',
              resize: 'vertical'
            }}
          />
          <button 
            className="btn btn-primary" 
            onClick={handleManualSubmit}
            disabled={isProcessing || !manualText.trim()}
            style={{ alignSelf: 'flex-end' }}
          >
            {isProcessing ? <Loader2 className="animate-spin" /> : 'Process Notes'}
          </button>
        </div>
      )}
    </div>
  );
}
