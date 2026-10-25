import React, { useState, useRef, useEffect } from 'react';
import { 
  Bot, 
  Sparkles, 
  Send, 
  HelpCircle, 
  Lightbulb, 
  Key, 
  Volume2, 
  ChevronRight, 
  MessageSquare,
  BookOpen,
  ArrowRight
} from 'lucide-react';
import { ProcessedVitals, CalibrationProfile, ChatMessage } from '../types';
import { AiAgentService } from '../services/aiAgent';

interface AIAgentPanelProps {
  vitals: ProcessedVitals;
  calibration: CalibrationProfile;
  aiService: AiAgentService;
}

export const AIAgentPanel: React.FC<AIAgentPanelProps> = ({
  vitals,
  calibration,
  aiService
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome_1',
      sender: 'agent',
      text: `Hello! I am **AuraSpectra AI**, your metabolic and multi-wavelength optical health copilot. 

I continuously analyze how your blood absorbs **Red (660nm)**, **Infrared (940nm)**, **Green (525nm)**, and **NIR (810nm)** wavelengths to calibrate your blood glucose, blood pressure, HRV, and vascular stiffness.

Tap any question below or ask me about your current scan!`,
      timestamp: Date.now(),
      suggestedPrompts: [
        "Explain my current reading",
        "How does NIR light detect glucose molecules?",
        "What do my blood pressure readings mean?"
      ]
    }
  ]);

  const [inputQuery, setInputQuery] = useState<string>('');
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState<boolean>(false);
  const [tempApiKey, setTempApiKey] = useState<string>(aiService.getApiKey());
  const [activeTab, setActiveTab] = useState<'agent' | 'physics'>('agent');
  
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSendMessage = async (queryText?: string) => {
    const text = (queryText || inputQuery).trim();
    if (!text) return;

    const userMsg: ChatMessage = {
      id: 'user_' + Date.now(),
      sender: 'user',
      text,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputQuery('');
    setIsTyping(true);

    try {
      const response = await aiService.answerUserQuestion(text, vitals, calibration);
      setMessages(prev => [...prev, response]);
    } catch (e) {
      setMessages(prev => [
        ...prev,
        {
          id: 'err_' + Date.now(),
          sender: 'agent',
          text: 'Encountered an issue processing that query. Please try again.',
          timestamp: Date.now()
        }
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSpeak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      // Strip markdown symbols for natural voice
      const cleanText = text.replace(/[*_#`]/g, '');
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = 1.05;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleSaveApiKey = () => {
    aiService.setApiKey(tempApiKey.trim());
    setShowApiKeyModal(false);
  };

  const liveBriefing = aiService.generateClinicalBriefing(vitals, calibration);

  return (
    <div className="rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl overflow-hidden flex flex-col h-[520px]">
      
      {/* Top Header & Tabs */}
      <div className="border-b border-slate-800 bg-slate-950/60 p-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-cyan-950">
              <Bot className="w-4 h-4" />
            </div>
            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-slate-950"></span>
          </div>
          <div>
            <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
              AuraSpectra AI Agent
              <span className="text-[10px] font-normal text-cyan-400 px-1.5 py-0.2 rounded bg-cyan-950/80 border border-cyan-800/40">
                Active Reasoning
              </span>
            </h3>
            <p className="text-[10px] text-slate-400">Autonomous multi-wavelength signal calibration</p>
          </div>
        </div>

        {/* Tab switch & API Key Settings */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setActiveTab('agent')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
              activeTab === 'agent' 
                ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-700/60' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Agent Chat
          </button>
          <button
            onClick={() => setActiveTab('physics')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
              activeTab === 'physics' 
                ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-700/60' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Light Physics
          </button>
          <button
            onClick={() => setShowApiKeyModal(true)}
            className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition"
            title="Configure Gemini LLM API Key (optional)"
          >
            <Key className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {activeTab === 'agent' ? (
        <div className="flex-1 flex flex-col min-h-0">
          
          {/* Live Clinical Briefing Banner */}
          <div className="bg-slate-950/40 border-b border-slate-800/70 p-3 text-xs text-slate-300 flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1 leading-relaxed whitespace-pre-line text-[11px]">
              {liveBriefing}
            </div>
            <button
              onClick={() => handleSpeak(liveBriefing)}
              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-cyan-300 transition flex-shrink-0"
              title="Read clinical briefing aloud"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Chat Transcript Area */}
          <div 
            ref={chatScrollRef}
            className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs text-slate-200"
          >
            {messages.map(msg => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 leading-relaxed shadow-sm ${
                    msg.sender === 'user'
                      ? 'bg-cyan-600 text-white rounded-tr-none'
                      : 'bg-slate-800/80 border border-slate-700/60 text-slate-200 rounded-tl-none whitespace-pre-line'
                  }`}
                >
                  {msg.text}
                </div>

                {/* Suggestions pill */}
                {msg.suggestedPrompts && msg.suggestedPrompts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2 max-w-[95%]">
                    {msg.suggestedPrompts.map((p, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSendMessage(p)}
                        className="text-[10px] px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 transition flex items-center gap-1"
                      >
                        <ChevronRight className="w-2.5 h-2.5 text-cyan-400" />
                        {p}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {isTyping && (
              <div className="flex items-center gap-1.5 text-xs text-slate-400 bg-slate-800/50 px-3 py-2 rounded-xl w-fit">
                <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce"></span>
                <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce delay-150"></span>
                <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce delay-300"></span>
                <span className="text-[11px] ml-1">Calibrating spectroscopy...</span>
              </div>
            )}
          </div>

          {/* Message Input Box */}
          <div className="border-t border-slate-800 p-2.5 bg-slate-950/60">
            <form
              onSubmit={e => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={inputQuery}
                onChange={e => setInputQuery(e.target.value)}
                placeholder="Ask about glucose optical shift, BP calibration, or stress index..."
                className="flex-1 bg-slate-800/90 border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"
              />
              <button
                type="submit"
                disabled={!inputQuery.trim() || isTyping}
                className="p-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white transition shadow-sm shadow-cyan-950"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>

        </div>
      ) : (
        /* Light Physics & Spectroscopy Explainer Tab */
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs text-slate-300">
          <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-800/50">
            <h4 className="font-semibold text-cyan-300 flex items-center gap-1.5 mb-1.5">
              <BookOpen className="w-4 h-4" />
              How Light Wavelengths Measure Your Blood
            </h4>
            <p className="text-[11px] leading-relaxed text-slate-300">
              When the sensor shines light through your fingertip, each wavelength is absorbed differently by hemoglobin, interstitial fluid, glucose, and vascular tissue:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-800/60 border border-rose-500/30">
              <span className="font-bold text-rose-400 block mb-1">🔴 Red Light (~660 nm)</span>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Deoxygenated hemoglobin absorbs ~10× more red light than oxygenated hemoglobin. This forms the numerator of the SpO2 ratio and maps venous vs arterial dynamics.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-800/60 border border-purple-500/30">
              <span className="font-bold text-purple-400 block mb-1">🟣 Infrared (~940 nm)</span>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Penetrates deep into vascular beds. Oxyhemoglobin absorbs IR strongly. Used as the denominator for oxygen saturation and the background water absorption baseline.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-800/60 border border-emerald-500/30">
              <span className="font-bold text-emerald-400 block mb-1">🟢 Green Light (~525 nm)</span>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Absorbed strongly at superficial skin arterioles. Provides superior signal-to-noise ratio for detecting systolic crest timing, beat intervals (RR), and microvascular HRV.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-800/60 border border-amber-500/30">
              <span className="font-bold text-amber-400 block mb-1">🟡 NIR Isobestic (~810 nm)</span>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                The magic isobestic point! Here, oxygenated and deoxygenated blood absorb light equally. Any shifts in absorption isolate non-hemoglobin blood plasma changes: specifically **blood glucose molecular overtone refraction**.
              </p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/60 text-[11px] text-slate-400 leading-relaxed">
            <strong className="text-white">Autonomic & Blood Pressure Modulations:</strong>
            <br />
            When you are calm, parasympathetic tone dilates peripheral arterioles, yielding a wide dicrotic notch and compliant pulse wave. When you are stressed, sympathetic vasoconstriction reflects the pulse wave earlier, raising systolic pressure and shifting the glucose absorption curve.
          </div>
        </div>
      )}

      {/* Gemini API Key Modal */}
      {showApiKeyModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-5 shadow-2xl">
            <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-2">
              <Key className="w-4 h-4 text-cyan-400" />
              Configure Google Gemini API Key
            </h3>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Optional: Enter your Gemini API key to enable live generative AI responses. If omitted, AuraSpectra uses its high-speed offline Heuristic Clinical Intelligence engine.
            </p>

            <input
              type="password"
              placeholder="AIzaSy..."
              value={tempApiKey}
              onChange={e => setTempApiKey(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white mb-4 focus:outline-none focus:border-cyan-500 font-mono"
            />

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowApiKeyModal(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveApiKey}
                className="px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold"
              >
                Save Key
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
