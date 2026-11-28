import { API_BACKEND_URL, CHATBOT_API_URL } from "../config";
import React, { useState, useContext, useEffect, useRef } from "react";
import { ThemeContext } from "../Context/ThemeContext";
import MarkdownMessage from "./MarkdownMessage";
import { getUser, getToken } from "../lib/auth";
import {
  createRecognizer,
  describeSpeechError,
  isSpeechSupported,
} from "../lib/speech";
import {
  MessageSquare,
  X,
  Send,
  Mic,
  MicOff,
  Maximize2,
  Minimize2,
  RotateCcw,
  GripHorizontal,
  Bot,
  Sparkles,
} from "lucide-react";

export default function Chatbot() {
  const { isDark } = useContext(ThemeContext);
  const [user, setUser] = useState(getUser);
  const [issues, setIssues] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [position, setPosition] = useState(null); // { x, y } in px, or null for default docked position
  const [isDragging, setIsDragging] = useState(false);

  const [messages, setMessages] = useState([
    {
      from: "bot",
      text: "👋 **Hi there!** I'm your **CiviQ Assistant**.\n\nHow can I help you today? You can ask about your reported issues, municipal services, or how to file a new report.",
    },
  ]);
  const [input, setInput] = useState("");

  const listRef = useRef(null);
  const inputRef = useRef(null);
  const recognizerRef = useRef(null);
  const windowRef = useRef(null);
  const dragRef = useRef({ startX: 0, startY: 0, initialPosX: 0, initialPosY: 0 });

  const speechSupported = isSpeechSupported();
  const MAX_INPUT_HEIGHT = 120;

  // Quick suggestion prompts
  const quickPrompts = [
    "How many issues do I have?",
    "Status of my recent reports",
    "How do I report a pothole or garbage?",
  ];

  // Composer auto-height adjustment
  useEffect(() => {
    const box = inputRef.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${Math.min(box.scrollHeight, MAX_INPUT_HEIGHT)}px`;
  }, [input, open]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  // Sync auth state
  useEffect(() => {
    const sync = () => setUser(getUser());
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => {
    if (open) setUser(getUser());
  }, [open]);

  // Fetch user issues
  useEffect(() => {
    if (!user) {
      setIssues([]);
      return;
    }

    let cancelled = false;

    fetch(`${API_BACKEND_URL}/api/user/issues`, {
      headers: { "Content-Type": "application/json", authorization: getToken() },
    })
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setIssues(d.issues || []);
      })
      .catch(() => {
        if (!cancelled) setIssues([]);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  // Cleanup speech recognizer
  useEffect(() => {
    if (!open && recognizerRef.current) recognizerRef.current.abort();
  }, [open]);

  useEffect(() => () => recognizerRef.current?.abort(), []);

  // Handle window drag
  const handleDragStart = (e) => {
    if (e.target.closest("button") || e.target.closest("a") || e.target.closest("textarea")) {
      return;
    }

    const clientX = e.type.includes("touch") ? e.touches[0].clientX : e.clientX;
    const clientY = e.type.includes("touch") ? e.touches[0].clientY : e.clientY;

    const rect = windowRef.current ? windowRef.current.getBoundingClientRect() : null;
    const curX = position ? position.x : (rect ? rect.left : window.innerWidth - 400);
    const curY = position ? position.y : (rect ? rect.top : window.innerHeight - 600);

    dragRef.current = {
      startX: clientX,
      startY: clientY,
      initialPosX: curX,
      initialPosY: curY,
    };
    setIsDragging(true);
  };

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isDragging) return;
      const clientX = e.type.includes("touch") ? e.touches[0].clientX : e.clientX;
      const clientY = e.type.includes("touch") ? e.touches[0].clientY : e.clientY;

      const deltaX = clientX - dragRef.current.startX;
      const deltaY = clientY - dragRef.current.startY;

      const widgetWidth = windowRef.current?.offsetWidth || 380;
      const widgetHeight = windowRef.current?.offsetHeight || 560;

      const newX = Math.min(
        Math.max(12, dragRef.current.initialPosX + deltaX),
        window.innerWidth - widgetWidth - 12
      );
      const newY = Math.min(
        Math.max(12, dragRef.current.initialPosY + deltaY),
        window.innerHeight - widgetHeight - 12
      );

      setPosition({ x: newX, y: newY });
    };

    const handleMouseUp = () => {
      if (isDragging) setIsDragging(false);
    };

    if (isDragging) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
      window.addEventListener("touchmove", handleMouseMove, { passive: false });
      window.addEventListener("touchend", handleMouseUp);
    }
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("touchmove", handleMouseMove);
      window.removeEventListener("touchend", handleMouseUp);
    };
  }, [isDragging]);

  // Adjust on screen resize
  useEffect(() => {
    const handleResize = () => {
      if (!position || !windowRef.current) return;
      const widgetWidth = windowRef.current.offsetWidth || 380;
      const widgetHeight = windowRef.current.offsetHeight || 560;
      setPosition((prev) => {
        if (!prev) return null;
        return {
          x: Math.min(Math.max(12, prev.x), window.innerWidth - widgetWidth - 12),
          y: Math.min(Math.max(12, prev.y), window.innerHeight - widgetHeight - 12),
        };
      });
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [position]);

  const toggleListening = () => {
    if (listening) {
      recognizerRef.current?.stop();
      return;
    }

    const recognizer = createRecognizer();
    if (!recognizer) return;

    recognizer.onresult = (event) => {
      setInput(
        Array.from(event.results)
          .map((result) => result[0].transcript)
          .join("")
      );
    };

    recognizer.onerror = (event) => {
      if (event.error !== "aborted") {
        setMessages((prev) => [
          ...prev,
          { from: "bot", text: describeSpeechError(event.error) },
        ]);
      }
      setListening(false);
    };

    recognizer.onend = () => setListening(false);

    recognizerRef.current = recognizer;
    recognizer.start();
    setListening(true);
  };

  const handleSendMessage = async (textToSend) => {
    const query = (textToSend || input).trim();
    if (!query) return;

    if (listening) recognizerRef.current?.abort();

    const userMsg = { from: "user", text: query };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput("");
    setLoading(true);

    const payloadMessages = updatedMessages.map((m) => ({
      role: m.from === "user" ? "user" : "assistant",
      content: m.text,
    }));

    const userData = {
      userName: user.name,
      issues: issues.map((i) => ({
        title: i.title,
        location: i.address,
        status: i.status,
        createdAt: i.createdAt,
        department: i.assigned_department,
      })),
    };

    try {
      const res = await fetch(`${CHATBOT_API_URL}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: payloadMessages, userData }),
      });

      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { from: "bot", text: data.answer || "I couldn't find an answer." },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { from: "bot", text: "⚠️ Server error. Please try again." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <>
      {/* CHAT WINDOW */}
      {open && (
        <div
          ref={windowRef}
          style={
            position
              ? {
                  position: "fixed",
                  left: `${position.x}px`,
                  top: `${position.y}px`,
                  zIndex: 9999,
                  userSelect: isDragging ? "none" : "auto",
                }
              : undefined
          }
          className={`z-50 flex flex-col rounded-2xl shadow-2xl border overflow-hidden ${
            position
              ? ""
              : "fixed bottom-24 right-4 sm:right-6 sm:bottom-24"
          } ${
            isExpanded
              ? "w-[calc(100vw-2rem)] sm:w-[480px] h-[80vh] max-h-[720px]"
              : "w-[calc(100vw-2rem)] sm:w-[380px] h-[72vh] max-h-[580px] min-h-[440px]"
          } ${
            isDark
              ? "bg-[#161618] border-neutral-800 text-neutral-100 shadow-[0_16px_48px_rgba(0,0,0,0.6)]"
              : "bg-white border-neutral-200/80 text-neutral-900 shadow-[0_16px_48px_rgba(0,0,0,0.15)]"
          }`}
        >
          {/* INTERCOM-STYLE HEADER (DRAG HANDLE) */}
          <div
            onMouseDown={handleDragStart}
            onTouchStart={handleDragStart}
            className={`px-4 py-3.5 select-none cursor-grab active:cursor-grabbing flex items-center justify-between border-b ${
              isDark
                ? "bg-[#1e1e22] border-neutral-800"
                : "bg-gradient-to-r from-blue-600 via-blue-600 to-indigo-600 text-white border-blue-700"
            }`}
          >
            {/* Left: Avatar & Assistant Info */}
            <div className="flex items-center gap-3">
              <div className="relative flex items-center justify-center w-10 h-10 rounded-full bg-white/15 backdrop-blur-sm ring-1 ring-white/20">
                <Bot className={`w-5 h-5 ${isDark ? "text-blue-400" : "text-white"}`} />
                {/* Active Indicator Dot */}
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 border-2 border-white rounded-full"></span>
              </div>
              <div>
                <div className="flex items-center gap-1.5 font-semibold text-sm leading-tight">
                  <span className={isDark ? "text-white" : "text-white"}>CiviQ Assistant</span>
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                </div>
                <div className={`text-[11px] font-normal leading-tight mt-0.5 ${
                  isDark ? "text-neutral-400" : "text-blue-100"
                }`}>
                  Online • Instant civic support
                </div>
              </div>
            </div>

            {/* Right: Window Controls */}
            <div className="flex items-center gap-1">
              {/* Drag Handle Icon Hint */}
              <div
                title="Drag to move window"
                className={`p-1.5 rounded-lg opacity-60 hover:opacity-100 transition-opacity ${
                  isDark ? "text-neutral-400 hover:bg-neutral-800" : "text-white/80 hover:bg-white/10"
                }`}
              >
                <GripHorizontal className="w-4 h-4" />
              </div>

              {/* Reset Position (visible when moved) */}
              {position && (
                <button
                  onClick={() => setPosition(null)}
                  title="Snap back to dock"
                  className={`p-1.5 rounded-lg transition-colors ${
                    isDark
                      ? "text-neutral-400 hover:text-white hover:bg-neutral-800"
                      : "text-white/80 hover:text-white hover:bg-white/10"
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}

              {/* Expand / Compact Toggle */}
              <button
                onClick={() => setIsExpanded((prev) => !prev)}
                title={isExpanded ? "Collapse size" : "Expand size"}
                className={`p-1.5 rounded-lg transition-colors ${
                  isDark
                    ? "text-neutral-400 hover:text-white hover:bg-neutral-800"
                    : "text-white/80 hover:text-white hover:bg-white/10"
                }`}
              >
                {isExpanded ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>

              {/* Close Button */}
              <button
                onClick={() => setOpen(false)}
                title="Close chat"
                className={`p-1.5 rounded-lg transition-colors ${
                  isDark
                    ? "text-neutral-400 hover:text-white hover:bg-neutral-800"
                    : "text-white/80 hover:text-white hover:bg-white/10"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* MESSAGES CONTAINER */}
          <div
            ref={listRef}
            className={`flex-1 min-h-0 p-4 space-y-3.5 overflow-y-auto ${
              isDark ? "bg-[#161618]" : "bg-neutral-50/50"
            }`}
          >
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex gap-2.5 ${
                  m.from === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {/* Bot Avatar Icon next to bot messages */}
                {m.from !== "user" && (
                  <div className="flex-shrink-0 w-7 h-7 mt-0.5 rounded-full bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`px-4 py-2.5 rounded-2xl text-[13.5px] leading-relaxed max-w-[82%] shadow-sm ${
                    m.from === "user"
                      ? "bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-tr-xs"
                      : isDark
                      ? "bg-[#232328] text-neutral-200 border border-neutral-800 rounded-tl-xs"
                      : "bg-white text-neutral-800 border border-neutral-200/70 rounded-tl-xs"
                  }`}
                >
                  {m.from === "user" ? (
                    m.text
                  ) : (
                    <MarkdownMessage text={m.text} />
                  )}
                </div>
              </div>
            ))}

            {/* Quick Suggestion Chips on initial view */}
            {messages.length === 1 && !loading && (
              <div className="pt-2 pl-9 space-y-1.5">
                <div className={`text-[11px] font-medium tracking-wide uppercase ${
                  isDark ? "text-neutral-500" : "text-neutral-400"
                }`}>
                  Suggested questions:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {quickPrompts.map((prompt, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(prompt)}
                      className={`text-left text-xs px-3 py-1.5 rounded-full border transition-colors ${
                        isDark
                          ? "bg-[#202024] border-neutral-700/80 text-neutral-300 hover:border-blue-500 hover:text-white"
                          : "bg-white border-neutral-200 text-neutral-700 hover:border-blue-500 hover:text-blue-600 hover:shadow-xs"
                      }`}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Loading Indicator */}
            {loading && (
              <div className="flex gap-2.5 justify-start">
                <div className="flex-shrink-0 w-7 h-7 mt-0.5 rounded-full bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Bot className="w-4 h-4" />
                </div>
                <div
                  className={`px-4 py-3 rounded-2xl rounded-tl-xs flex items-center gap-1.5 shadow-sm ${
                    isDark
                      ? "bg-[#232328] border border-neutral-800"
                      : "bg-white border border-neutral-200/70"
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            )}
          </div>

          {/* INPUT COMPOSER */}
          <div
            className={`p-3 border-t ${
              isDark
                ? "bg-[#18181b] border-neutral-800/90"
                : "bg-white border-neutral-200/80"
            }`}
          >
            <div
              className={`flex items-end gap-2 p-1.5 rounded-xl border ${
                isDark
                  ? "bg-[#222226] border-neutral-700/80 focus-within:border-blue-500/80 focus-within:ring-1 focus-within:ring-blue-500/30"
                  : "bg-neutral-50 border-neutral-200 focus-within:border-blue-500 focus-within:bg-white focus-within:ring-1 focus-within:ring-blue-500/20"
              }`}
            >
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder={
                  listening ? "Listening to your voice..." : "Type your message..."
                }
                className={`flex-1 px-2.5 py-1.5 text-sm bg-transparent resize-none overflow-y-auto leading-relaxed focus:outline-none ${
                  isDark ? "text-neutral-100 placeholder-neutral-500" : "text-neutral-900 placeholder-neutral-400"
                }`}
              />

              {/* Voice Input Button */}
              {speechSupported && (
                <button
                  onClick={toggleListening}
                  disabled={loading}
                  aria-label={listening ? "Stop voice input" : "Start voice input"}
                  title={listening ? "Stop listening" : "Voice dictation"}
                  className={`p-2 rounded-lg ${
                    listening
                      ? "bg-red-500 text-white animate-pulse"
                      : isDark
                      ? "text-neutral-400 hover:text-white hover:bg-neutral-700/60"
                      : "text-neutral-500 hover:text-neutral-800 hover:bg-neutral-200/60"
                  }`}
                >
                  {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
              )}

              {/* Send Button */}
              <button
                onClick={() => handleSendMessage()}
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className={`p-2 rounded-lg text-white flex items-center justify-center transition-transform active:scale-95 ${
                  loading || !input.trim()
                    ? "bg-neutral-300 dark:bg-neutral-700 cursor-not-allowed opacity-60"
                    : "bg-blue-600 hover:bg-blue-500 shadow-sm hover:scale-105"
                }`}
              >
                <Send className="w-4 h-4" />
              </button>
            </div>

            {/* Subtle Brand Footer */}
            <div className="flex items-center justify-center gap-1 mt-2 text-[10px] text-neutral-400 dark:text-neutral-500 select-none">
              <Sparkles className="w-2.5 h-2.5 text-blue-500" />
              <span>Powered by CiviQ AI</span>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING LAUNCHER BUTTON (INTERCOM STYLE) */}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close chat" : "Open chat assistant"}
        className={`fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-50 w-14 h-14 rounded-full flex items-center justify-center shadow-xl transition-transform duration-150 hover:scale-110 active:scale-95 ${
          open
            ? isDark
              ? "bg-neutral-800 text-white hover:bg-neutral-700 shadow-black/40 ring-2 ring-neutral-700"
              : "bg-neutral-900 text-white hover:bg-black shadow-black/20 ring-2 ring-neutral-300"
            : "bg-gradient-to-tr from-blue-600 via-blue-600 to-indigo-600 text-white shadow-blue-500/30 ring-4 ring-blue-500/20"
        }`}
      >
        {open ? (
          <X className="w-6 h-6" />
        ) : (
          <div className="relative flex items-center justify-center">
            <MessageSquare className="w-6 h-6" />
            {/* Pulsing indicator */}
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full ring-2 ring-white"></span>
          </div>
        )}
      </button>
    </>
  );
}
