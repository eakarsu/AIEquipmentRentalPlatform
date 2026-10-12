import NativeAIControls from "../../components/NativeAIControls.jsx";
import React, { useState, useRef, useEffect } from 'react';
import api from '../../api';
import toast from 'react-hot-toast';
import NativeAIReport from '../../components/NativeAIReport';
import { FiMessageSquare, FiSend, FiCpu, FiUser } from 'react-icons/fi';

export default function AIChatbot() {
  const [messages, setMessages] = useState([{ role: 'assistant', content: 'Hello! I\'m your AI Equipment Rental Assistant. How can I help you today? I can help you find equipment, answer questions about rentals, pricing, and more!' }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);
    try {
      const context = messages.slice(-4).map(m => `${m.role}: ${m.content}`).join('\n');
      const { data } = await api.post('/ai/chatbot', { message: userMsg, context });
      setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
    } catch (err) {
      toast.error('Failed to get response');
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' }]);
    } finally { setLoading(false); }
  };

  return (
    <NativeAIControls busy={loading} context="EquipmentRentalPlatform"><div className="h-[calc(100vh-120px)] flex flex-col">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center"><FiMessageSquare className="text-white" size={24} /></div>
        <div><h1 className="text-2xl font-bold">AI Chatbot</h1><p className="text-gray-500">Your intelligent rental assistant</p></div>
      </div>

      <div className="flex-1 bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === 'user' ? 'bg-indigo-100' : 'bg-gradient-to-br from-purple-500 to-indigo-600'}`}>
                {msg.role === 'user' ? <FiUser className="text-indigo-600" size={16} /> : <FiCpu className="text-white" size={16} />}
              </div>
              <div className={`max-w-[70%] rounded-2xl px-4 py-3 ${msg.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-800'}`}>
                {msg.role === 'assistant' ? (
                  <div className="ai-response prose prose-sm max-w-none"><NativeAIReport response={msg.content} compact /></div>
                ) : (
                  <p className="text-sm">{msg.content}</p>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center"><FiCpu className="text-white" size={16} /></div>
              <div className="bg-gray-100 rounded-2xl px-4 py-3"><div className="flex gap-1"><div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" /><div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay:'150ms'}} /><div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay:'300ms'}} /></div></div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={sendMessage} className="p-4 border-t border-gray-100 flex gap-3">
          <input data-ai-field={"input"} value={input} onChange={e => setInput(e.target.value)} placeholder="Ask about equipment, pricing, rentals..." className="flex-1 px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-400" disabled={loading} />
          <button type="submit" disabled={loading || !input.trim()} className="px-6 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-500 transition-colors disabled:opacity-50"><FiSend size={18} /></button>
        </form>
      </div>
    </div></NativeAIControls>
  );
}
