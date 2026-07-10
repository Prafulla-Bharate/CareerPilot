import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  MessageCircle, X, Send, Loader2,
  BookOpen, Mic, Briefcase, TrendingUp, BarChart3, User,
  Minimize2,
} from 'lucide-react';
import { chatService } from '@/services/chat.service';

// ─── Types ─────────────────────────────────────────────────────────────────

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  links?: { label: string; href: string }[];
}

// ─── Default Quick Suggestions (shown before first message) ────────────────

const DEFAULT_SUGGESTIONS = [
  { label: '📚 Learning path', text: 'How do I follow my learning path?' },
  { label: '🎤 Interview tips', text: 'How do I prepare for interviews?' },
  { label: '💼 Find jobs', text: 'How to find matching jobs?' },
  { label: '🚀 Career path', text: 'Which career is best for me?' },
];

// ─── Event bus for "Ask AI" button ─────────────────────────────────────────

const OPEN_EVENT = 'carerai:open-chatbot';
export const openChatbot = () => window.dispatchEvent(new Event(OPEN_EVENT));

// ─── Component ──────────────────────────────────────────────────────────────

const FloatingChatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: "Hi! I'm your CareerPilot advisor. I can help with career guidance, interview prep, learning paths, job search, and anything along your career journey. What would you like to know?",
      links: [
        { label: 'Career Predictions', href: '/predictions' },
        { label: 'Interview Prep', href: '/interview' },
        { label: 'My Learning Path', href: '/learning' },
      ],
    },
  ]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  // Dynamic suggestions from last AI response
  const [dynamicSuggestions, setDynamicSuggestions] = useState<string[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Listen for external "open" trigger
  useEffect(() => {
    const handler = () => setIsOpen(true);
    window.addEventListener(OPEN_EVENT, handler);
    return () => window.removeEventListener(OPEN_EVENT, handler);
  }, []);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  const handleSend = useCallback(async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || isThinking) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsThinking(true);
    setDynamicSuggestions([]);

    try {
      const result = await chatService.sendMessage({
        message: content,
        conversation_id: conversationId,
        context: {
          current_page: window.location.pathname,
        },
      });

      // Persist conversation ID for follow-up messages
      if (result.conversation_id) {
        setConversationId(result.conversation_id);
      }

      // Map backend actions → links
      const links = (result.actions ?? []).map((a) => ({
        label: a.label,
        href: a.url,
      }));

      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: result.message,
        links: links.length > 0 ? links : undefined,
      };

      setMessages((prev) => [...prev, assistantMsg]);

      // Show follow-up suggestions from AI
      if (result.suggestions?.length) {
        setDynamicSuggestions(result.suggestions.slice(0, 3));
      }
    } catch (err: unknown) {
      const isAuthError =
        (err as { response?: { status?: number } })?.response?.status === 401 ||
        (err as { response?: { status?: number } })?.response?.status === 403;

      const errMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: isAuthError
          ? "Please log in to use the AI assistant."
          : "Sorry, I'm having trouble connecting right now. Please try again in a moment.",
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsThinking(false);
    }
  }, [input, isThinking, conversationId]);

  return (
    <>
      {/* Floating Trigger Button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            onClick={() => setIsOpen(true)}
            className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-primary to-accent text-white shadow-2xl shadow-primary/40 flex items-center justify-center hover:scale-110 transition-transform group"
            aria-label="Open AI assistant"
          >
            <MessageCircle className="w-6 h-6 group-hover:scale-110 transition-transform" />
            {/* Pulse ring */}
            <span className="absolute inset-0 rounded-full bg-primary/30 animate-ping" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="fixed bottom-6 right-6 z-50 w-[380px] max-w-[calc(100vw-2rem)] bg-card rounded-2xl shadow-2xl border border-border flex flex-col overflow-hidden"
            style={{ height: '520px' }}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-primary to-accent p-4 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
                  <MessageCircle className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-white text-sm">Career Advisor</h3>
                  <p className="text-[11px] text-white/70 flex items-center gap-1">
                    <span className={`w-1.5 h-1.5 rounded-full inline-block ${isThinking ? 'bg-yellow-300 animate-pulse' : 'bg-green-400'}`} />
                    {isThinking ? 'Thinking…' : 'Online — Ready to help'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                aria-label="Close"
              >
                <X className="w-3.5 h-3.5 text-white" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} gap-1.5`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-primary text-primary-foreground rounded-br-sm'
                        : 'bg-muted text-foreground rounded-bl-sm'
                    }`}
                  >
                    {msg.content}
                  </div>

                  {/* Navigation links */}
                  {msg.links && msg.links.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 max-w-[85%]">
                      {msg.links.map((link) => (
                        <Link
                          key={link.href}
                          to={link.href}
                          onClick={() => setIsOpen(false)}
                          className="inline-flex items-center gap-1 text-xs bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 px-2.5 py-1 rounded-full transition-colors font-medium"
                        >
                          {link.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </motion.div>
              ))}

              {/* Thinking indicator */}
              {isThinking && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex justify-start"
                >
                  <div className="bg-muted rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </motion.div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Quick Suggestions — default on first open, dynamic after AI responds */}
            {!isThinking && (messages.length <= 1 || dynamicSuggestions.length > 0) && (
              <div className="px-4 pb-2 flex flex-wrap gap-1.5 flex-shrink-0">
                {messages.length <= 1
                  ? DEFAULT_SUGGESTIONS.map((s) => (
                      <button
                        key={s.text}
                        onClick={() => handleSend(s.text)}
                        className="text-xs bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground border border-border px-2.5 py-1.5 rounded-full transition-colors"
                      >
                        {s.label}
                      </button>
                    ))
                  : dynamicSuggestions.map((s) => (
                      <button
                        key={s}
                        onClick={() => handleSend(s)}
                        className="text-xs bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 px-2.5 py-1.5 rounded-full transition-colors font-medium"
                      >
                        {s}
                      </button>
                    ))}
              </div>
            )}

            {/* Input */}
            <div className="p-3 border-t border-border flex-shrink-0">
              <div className="flex gap-2 items-center">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Ask anything about your career…"
                  className="flex-1 h-9 text-sm bg-muted border-0 focus-visible:ring-1 focus-visible:ring-primary/50 rounded-xl"
                  disabled={isThinking}
                />
                <Button
                  onClick={() => handleSend()}
                  disabled={isThinking || !input.trim()}
                  size="icon"
                  className="h-9 w-9 rounded-xl flex-shrink-0"
                >
                  {isThinking ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default FloatingChatbot;
