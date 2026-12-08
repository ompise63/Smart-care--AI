import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Loader2,
  Mic,
  MicOff,
  Send,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { api } from '../services/api';
import {
  findVoiceForLanguage,
  getSpeechRecognitionConstructor,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  speakText,
  stopSpeaking,
} from '../services/voice';

const QUICK_SUGGESTIONS = [
  'Where is Cardiology and what are the OPD hours?',
  'Which doctors are available in Pediatrics?',
  'What are the hospital visiting hours?',
  'How do I request an appointment?',
  'Where is the Pharmacy and Diagnostic Lab?',
];

export default function ChatAssistant({ t, selectedLang, onNavigate }) {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      content: t.chatWelcome,
      mode: 'demo',
      isEmergency: false,
      suggestions: ['Departments & Floors', 'OPD & Visiting Hours', 'Request Appointment'],
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState('');
  const [ttsSupportedForLang, setTtsSupportedForLang] = useState(false);

  const recognitionRef = useRef(null);
  const messagesEndRef = useRef(null);
  const sttSupported = isSpeechRecognitionSupported();
  const ttsSupported = isSpeechSynthesisSupported();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    const checkVoices = () => {
      const voice = findVoiceForLanguage(selectedLang.bcp47);
      setTtsSupportedForLang(Boolean(voice));
    };
    checkVoices();
    if (ttsSupported && window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = checkVoices;
    }
    return () => {
      stopSpeaking();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, [selectedLang.bcp47, ttsSupported]);

  const sendMessage = async (textToSend) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setError('');
    setVoiceNotice('');

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const nextHistory = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.sendChat({
        message: trimmed,
        language_code: selectedLang.code,
        language_name: selectedLang.name,
        history: nextHistory,
      });

      const assistantMsg = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        mode: res.mode,
        isEmergency: res.is_emergency_escalation,
        disclaimer: res.disclaimer,
        suggestions: res.suggested_actions || [],
      };
      setMessages((prev) => [...prev, assistantMsg]);

      if (!isMuted && ttsSupportedForLang) {
        speakText(res.reply, selectedLang.bcp47, {
          onError: (msg) => setVoiceNotice(msg),
        });
      }
    } catch (err) {
      setError(err.message || 'Unable to reach SmartCare AI right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleClearChat = () => {
    stopSpeaking();
    setError('');
    setVoiceNotice('');
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: t.chatWelcome,
        mode: 'demo',
        isEmergency: false,
        suggestions: ['Departments & Floors', 'OPD & Visiting Hours', 'Request Appointment'],
      },
    ]);
  };

  const toggleListening = () => {
    setVoiceNotice('');
    if (!sttSupported) {
      setVoiceNotice(
        'Voice input (Speech-to-Text) is not supported in this browser. Please use Chrome or Edge, or type your message.'
      );
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition = getSpeechRecognitionConstructor();
    const recognition = new SpeechRecognition();
    recognition.lang = selectedLang.bcp47;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript.trim()) {
        setInput(transcript);
        sendMessage(transcript);
      }
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setVoiceNotice('Microphone permission was denied. Please allow microphone access in your browser settings.');
      } else if (event.error === 'language-not-supported') {
        setVoiceNotice(
          `Speech recognition for ${selectedLang.name} (${selectedLang.bcp47}) is not supported by this browser.`
        );
      } else if (event.error === 'no-speech') {
        setVoiceNotice('No speech was detected. Please try speaking again.');
      } else {
        setVoiceNotice(`Voice input error: ${event.error}. You can type your question instead.`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceNotice('Could not start microphone. Please check browser permissions.');
    }
  };

  const handleToggleMute = () => {
    if (!isMuted) {
      stopSpeaking();
    }
    setIsMuted((prev) => !prev);
  };

  return (
    <div className="chat-shell" dir={selectedLang.dir}>
      <div className="chat-header">
        <div className="chat-title-group">
          <div className="chat-avatar">
            <Bot size={22} />
          </div>
          <div>
            <h3>{t.chatTitle}</h3>
            <p className="chat-subtitle">
              Language: <strong>{selectedLang.name}</strong> ({selectedLang.nativeName})
              {selectedLang.dir === 'rtl' ? ' • RTL' : ''}
            </p>
          </div>
        </div>

        <div className="chat-controls">
          <button
            type="button"
            className="btn-icon"
            onClick={handleToggleMute}
            title={isMuted ? 'Unmute spoken responses' : 'Mute spoken responses'}
            aria-label={isMuted ? 'Unmute spoken responses' : 'Mute spoken responses'}
          >
            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          <button
            type="button"
            className="btn-icon"
            onClick={handleClearChat}
            title={t.chatClear}
            aria-label={t.chatClear}
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      <div className="chat-voice-status">
        <span>
          Voice Input: {sttSupported ? `Ready (${selectedLang.bcp47})` : 'Not supported in this browser'}
        </span>
        <span>•</span>
        <span>
          Spoken Output:{' '}
          {!ttsSupported
            ? 'Not supported'
            : ttsSupportedForLang
              ? isMuted
                ? 'Muted'
                : `Voice available (${selectedLang.bcp47})`
              : `No ${selectedLang.name} voice installed on this device (text works)`}
        </span>
      </div>

      <div className="chat-disclaimer">
        <AlertTriangle size={16} />
        <span>{t.medicalDisclaimer}</span>
      </div>

      <div className="chat-messages" role="log" aria-live="polite">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`chat-bubble-row ${msg.role === 'user' ? 'user-row' : 'bot-row'}`}
          >
            <div
              className={`chat-bubble ${msg.role === 'user' ? 'user-bubble' : 'bot-bubble'} ${
                msg.isEmergency ? 'emergency-bubble' : ''
              }`}
            >
              {msg.role === 'assistant' && msg.mode && (
                <div className="bubble-badge-row">
                  <span className={`mode-badge mode-${msg.mode}`}>
                    {msg.mode === 'ai'
                      ? 'Gemini AI'
                      : msg.mode === 'safety_escalation'
                        ? 'Safety Escalation'
                        : 'Demo AI Mode'}
                  </span>
                </div>
              )}
              <div className="bubble-text">{msg.content}</div>
              {msg.suggestions && msg.suggestions.length > 0 && (
                <div className="bubble-actions">
                  {msg.suggestions.map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      className="chip-btn"
                      onClick={() => {
                        if (sug.toLowerCase().includes('appointment')) {
                          onNavigate('appointment');
                        } else if (sug.toLowerCase().includes('emergency')) {
                          onNavigate('emergency');
                        } else if (sug.toLowerCase().includes('doctor')) {
                          onNavigate('doctors');
                        } else if (sug.toLowerCase().includes('department')) {
                          onNavigate('departments');
                        } else if (sug.toLowerCase().includes('staff') || sug.toLowerCase().includes('helpdesk')) {
                          onNavigate('contact');
                        } else {
                          sendMessage(sug);
                        }
                      }}
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="chat-bubble-row bot-row">
            <div className="chat-bubble bot-bubble typing-bubble">
              <Loader2 size={16} className="spin" />
              <span>SmartCare AI is typing...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="quick-prompts">
        {QUICK_SUGGESTIONS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="chip-btn"
            onClick={() => sendMessage(prompt)}
            disabled={loading}
          >
            {prompt}
          </button>
        ))}
      </div>

      {voiceNotice && <div className="inline-alert info">{voiceNotice}</div>}
      {error && <div className="inline-alert error">{error}</div>}

      <form className="chat-input-bar" onSubmit={handleFormSubmit}>
        <button
          type="button"
          className={`mic-btn ${isListening ? 'listening' : ''}`}
          onClick={toggleListening}
          title={isListening ? 'Stop listening' : 'Start voice input'}
          aria-label={isListening ? 'Stop listening' : 'Start voice input'}
        >
          {isListening ? <MicOff size={20} /> : <Mic size={20} />}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.chatPlaceholder}
          maxLength={1000}
          aria-label="Chat message input"
        />

        <button type="submit" className="btn-primary send-btn" disabled={loading || !input.trim()}>
          <Send size={18} />
          <span>{t.chatSend}</span>
        </button>
      </form>
    </div>
  );
}
