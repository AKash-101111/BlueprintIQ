import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Sparkles } from 'lucide-react';
import { askFloatingAssistant } from '../services/geminiService';

interface FloatingAssistantProps {
  currentProject: any;
  apiKey: string | null;
}

interface ChatMessage {
  sender: 'user' | 'assistant';
  text: string;
}

export const FloatingAssistant: React.FC<FloatingAssistantProps> = ({ currentProject, apiKey }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { sender: 'assistant', text: "Hello! I am your BlueprintIQ Assistant. Ask me anything about material counts, cost-saving suggestions, solar potential, or construction schedules for your current blueprint." }
  ]);
  const [inputMsg, setInputMsg] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messageEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messageEndRef.current) {
      messageEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMsg.trim()) return;

    const userText = inputMsg;
    setInputMsg('');
    setMessages(prev => [...prev, { sender: 'user', text: userText }]);
    setIsTyping(true);

    try {
      const reply = await askFloatingAssistant(userText, currentProject, apiKey);
      setMessages(prev => [...prev, { sender: 'assistant', text: reply }]);
    } catch (err) {
      setMessages(prev => [...prev, { sender: 'assistant', text: "Sorry, I ran into an issue connecting to the estimation brain. Please check your settings." }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <>
      <div 
        className="ai-assistant-trigger"
        onClick={() => setIsOpen(!isOpen)}
        title="Open AI Assistant"
      >
        {isOpen ? <X size={24} /> : <MessageSquare size={24} />}
      </div>

      <div className={`ai-chat-window glass ${isOpen ? 'open' : ''}`}>
        <div className="ai-chat-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #1E90FF, #FF6B35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white'
            }}>
              <Sparkles size={16} />
            </div>
            <div>
              <div className="heading-sm" style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 4 }}>
                BlueprintIQ Copilot
                <span className="badge badge-blue" style={{ fontSize: 8, padding: '2px 5px' }}>AI</span>
              </div>
              <div style={{ fontSize: 10, color: 'var(--text-secondary)' }}>
                {apiKey ? 'Gemini 2.0 Connected' : 'Running in Simulator Mode'}
              </div>
            </div>
          </div>
          <button 
            onClick={() => setIsOpen(false)}
            style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>

        <div className="ai-chat-messages">
          {messages.map((m, idx) => (
            <div 
              key={idx} 
              className={`chat-message ${m.sender}`}
              style={{
                display: 'flex',
                gap: 8,
                alignItems: 'flex-start'
              }}
            >
              {m.sender === 'assistant' && (
                <div style={{
                  padding: 4,
                  borderRadius: '50%',
                  background: 'rgba(255,255,255,0.05)',
                  color: 'var(--accent-orange)'
                }}>
                  <Sparkles size={12} />
                </div>
              )}
              <span style={{ flex: 1, whiteSpace: 'pre-line' }}>{m.text}</span>
            </div>
          ))}
          {isTyping && (
            <div className="chat-message assistant" style={{ fontStyle: 'italic', color: 'var(--text-secondary)', display: 'flex', gap: 8 }}>
              <Sparkles size={12} className="skeleton" style={{ borderRadius: '50%', width: 12, height: 12 }} />
              Copilot is calculating...
            </div>
          )}
          <div ref={messageEndRef} />
        </div>

        <form className="ai-chat-input-area" onSubmit={handleSend}>
          <input
            type="text"
            className="ai-chat-input"
            placeholder={currentProject ? `Ask about "${currentProject.name}"...` : "Ask a construction question..."}
            value={inputMsg}
            onChange={(e) => setInputMsg(e.target.value)}
          />
          <button 
            type="submit" 
            className="btn btn-primary"
            style={{ padding: '8px 12px', borderRadius: 'var(--radius-sm)' }}
          >
            <Send size={14} />
          </button>
        </form>
      </div>
    </>
  );
};
