'use client'
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiSend,
  FiHome,
  FiBookmark,
  FiShare2,
  FiArrowRight,
  FiUser,
  FiZap,
  FiStar,
  FiTrendingUp,
  FiTrash2,
  FiCode,
  FiDownload,
  FiX,
  FiCheckCircle, // Added for success icon
  FiLoader // Added for loading icon
} from 'react-icons/fi';
import Image from 'next/image';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { saveAs } from 'file-saver';
import { useStore } from '@/lib/storage';


const Orvyn = () => {
  // Core state
  const [currentView, setCurrentView] = useState('chat');
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [generatedCode, setGeneratedCode] = useState('');
  const [hasInputText, setHasInputText] = useState(false); // To enable/disable send button
  const [showHQProcessingModal, setShowHQProcessingModal] = useState(false);
  const [hqProcessingStage, setHqProcessingStage] = useState('processing'); // 'processing' or 'sending'

  // Refs for better control
  const inputRef = useRef(null);
  const chatContainerRef = useRef(null); // Ref for chat scroll
  const hqProgressBarRef = useRef(null); // Ref for HQ processing bar

  // Store state
  const store = useStore();

  // Initialize conversation on mount
  useEffect(() => {
    if (!store.conversation || store.conversation.length === 0) {
      const welcomeMessage = {
        role: 'assistant',
        content: "Welcome to Orvyn! I'm your AI assistant ready to transform your ideas into amazing app concepts. Describe what you want to build!",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        id: `msg_${Date.now()}`,
        finalized: false
      };
      store.setConversation([welcomeMessage]);
    }
  }, []);

  // Auto-scroll to bottom when new messages arrive or typing status changes
  useEffect(() => {
    const scrollToBottom = () => {
      if (chatContainerRef.current) {
        chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
      }
    };

    // Use requestAnimationFrame for smoother scroll after render cycle
    requestAnimationFrame(scrollToBottom);
  }, [store.conversation, isTyping]); // Depend on conversation and isTyping to trigger scroll

  // Input change handler
  const handleInputChange = () => {
    if (inputRef.current) {
      setHasInputText(inputRef.current.value.trim().length > 0);
    }
  };

  // Send message function
  const sendMessage = async (event) => {
    event.preventDefault(); // Prevent default form submission behavior

    const messageText = inputRef.current ? inputRef.current.value.trim() : '';
    if (!messageText || isLoading) return;

    // Clear input directly via ref and reset hasInputText state immediately
    if (inputRef.current) {
      inputRef.current.value = '';
      setHasInputText(false);
      inputRef.current.focus(); // Keep focus after clearing
    }

    // Create user message
    const userMessage = {
      role: 'user',
      content: messageText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      id: `msg_${Date.now()}_user`,
      finalized: false
    };

    // Add user message to conversation immediately
    const updatedConversation = [...(store.conversation || []), userMessage];
    store.setConversation(updatedConversation);

    // Set loading states for UI feedback
    setIsLoading(true);
    setIsTyping(true); // Show typing indicator right away

    try {
      const apiMessages = [
        {
          role: "system",
          content: `You are Orvyn AI, an expert app and game concept generator. Transform user prompts into structured app/game ideas with:

APP CONCEPT ANALYSIS:
- Core concept and unique selling proposition
- Target audience and use cases
- Key features (3-5 main features)
- Technical requirements and suggested tech stack
- Monetization strategies
- UI/UX considerations

GAME CONCEPT ANALYSIS:
- Game genre and core mechanics
- Gameplay loop and progression systems
- Art style and visual direction
- Platform recommendations
- Difficulty curve and player engagement

RESPONSE FORMAT:
- Start with an engaging title
- Provide structured breakdown
- Use emojis for visual appeal
- Keep responses concise but comprehensive
- End with a call-to-action to save or share

TONE: Professional yet exciting, like a creative studio consultant.`
        },
        ...updatedConversation.slice(-5).map(msg => ({
          role: msg.role,
          content: msg.content
        }))
      ];

      const response = await fetch("/api/agent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ messages: apiMessages }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      if (data?.reply) {
        const assistantMessage = {
          role: 'assistant',
          content: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          id: `msg_${Date.now()}_assistant`,
          finalized: false
        };

        const finalConversation = [...updatedConversation, assistantMessage];
        store.setConversation(finalConversation);

        const newStats = {
          ...store.userStats,
          totalIdeas: (store.userStats?.totalIdeas || 0) + 1,
          progressValue: Math.min((store.userStats?.progressValue || 0) + 10, 100)
        };
        store.setUserStats(newStats);
      }
    } catch (error) {
      console.error("API Error:", error);

      const errorMessage = {
        role: 'assistant',
        content: "Sorry, I'm having trouble connecting right now. Please try again in a moment!",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        id: `msg_${Date.now()}_error`,
        finalized: false
      };

      const errorConversation = [...updatedConversation, errorMessage];
      store.setConversation(errorConversation);
    } finally {
      setIsLoading(false);
      setIsTyping(false); // Hide typing indicator
      if (inputRef.current) {
        inputRef.current.focus(); // Ensure input re-focuses after loading
      }
    }
  };

  // Finalize idea
  const handleFinalizeIdea = (messageId) => {
    const updatedConversation = store.conversation.map(msg =>
      msg.id === messageId ? { ...msg, finalized: true } : msg
    );
    store.setConversation(updatedConversation);
  };

  // Build code
  const handleBuildCode = async (message) => {
    if (!message.finalized || isLoading) return;

    setIsLoading(true);

    try {
      const codePrompt = {
        role: "system",
        content: `You are an expert full-stack developer for Orvyn AI. Generate production-ready, complete applications based on the concept provided.

REQUIREMENTS:
- Create a SINGLE HTML FILE with embedded CSS and JavaScript
- Use modern HTML5, CSS3, and vanilla JavaScript (ES6+)
- NO external frameworks or libraries except CDN links if absolutely necessary
- Make it fully responsive (mobile-first design)
- Include proper error handling and input validation
- Add smooth animations and transitions
- Use modern CSS features (Grid, Flexbox, CSS Variables)
- Implement proper accessibility features (ARIA labels, semantic HTML)
- Add comprehensive comments explaining the code

STRUCTURE:
1. Clean HTML5 semantic structure
2. Modern CSS with:
   - CSS Variables for theming
   - Responsive design (mobile, tablet, desktop)
   - Smooth animations and hover effects
   - Modern color schemes and typography
3. Functional JavaScript with:
   - Modular code structure
   - Event handling
   - Local storage for data persistence
   - Error handling
   - Performance optimizations

STYLE GUIDELINES:
- Use modern design trends (gradients, shadows, rounded corners)
- Implement dark/light theme if appropriate
- Ensure 60fps animations
- Use proper color contrast for accessibility
- Mobile-first responsive design

OUTPUT FORMAT:
- Provide ONLY the complete HTML file code
- No explanations or markdown formatting
- Ready to save and run immediately

App Concept: ${message.content}

Generate a complete, production-ready HTML application implementing this concept.`
      };

      const response = await fetch("/api/agent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ messages: [codePrompt] }),
      });

      if (!response.ok) {
        throw new Error(`Code generation failed: ${response.status}`);
      }

      const data = await response.json();

      if (data?.reply) {
        let cleanCode = data.reply.trim();

        if (cleanCode.startsWith('```html')) {
          cleanCode = cleanCode.replace(/^```html\s*\n/, '').replace(/\n```\s*$/, '');
        } else if (cleanCode.startsWith('```')) {
          cleanCode = cleanCode.replace(/^```[a-zA-Z]*\s*\n/, '').replace(/\n```\s*$/, '');
        }

        setGeneratedCode(cleanCode);
        setShowDownloadModal(true);

        const newStats = {
          ...store.userStats,
          progressValue: Math.min((store.userStats?.progressValue || 0) + 20, 100)
        };
        store.setUserStats(newStats);

        if (store.addAgentTickets) {
          store.addAgentTickets(1);
        }
      }
    } catch (error) {
      console.error("Code generation error:", error);
      alert("Failed to generate code. Please try again!");
    } finally {
      setIsLoading(false);
    }
  };

  // Download code
  const handleDownloadCode = () => {
    if (!generatedCode) return;

    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0];
      const filename = `Orvyn-app-${timestamp}-${Date.now()}.html`;

      const blob = new Blob([generatedCode], {
        type: 'text/html;charset=utf-8'
      });

      saveAs(blob, filename);
      setShowDownloadModal(false);
      setGeneratedCode('');
    } catch (error) {
      console.error("Download error:", error);
      alert("Failed to download file. Please try again!");
    }
  };

  // Save idea
  const handleSaveIdea = (message) => {
    if (message.role !== 'assistant') return;

    const newIdea = {
      id: `idea_${Date.now()}`,
      content: message.content,
      title: message.content.split('\n')[0].substring(0, 50) + '...',
      timestamp: new Date().toLocaleDateString(),
      tags: ['AI Generated', message.finalized ? 'Finalized' : 'Draft'],
      finalized: message.finalized || false,
    };

    const updatedIdeas = [...(store.savedIdeas || []), newIdea];
    store.setSavedIdeas(updatedIdeas);
  };

  // Share idea
  const handleShareIdea = async (message) => {
    const shareText = `${message.content}\n\nGenerated with Orvyn AI`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Orvyn App Concept',
          text: shareText,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(shareText);
        alert('Copied to clipboard!');
      }

      const newStats = {
        ...store.userStats,
        sharedCount: (store.userStats?.sharedCount || 0) + 1,
        progressValue: Math.min((store.userStats?.progressValue || 0) + 5, 100)
      };
      store.setUserStats(newStats);
    } catch (error) {
      console.error("Share error:", error);
    }
  };

  // Send to HQ with processing bar
  const handleSendToHQ = async (message) => {
    setShowHQProcessingModal(true);
    setHqProcessingStage('processing');

    try {
      // Animate progress bar (simulated)
      let progress = 0;
      const interval = setInterval(() => {
        progress += 10;
        if (hqProgressBarRef.current) {
          hqProgressBarRef.current.style.width = `${progress}%`;
        }
        if (progress >= 100) {
          clearInterval(interval);
        }
      }, 200); // 10 steps * 200ms = 2 seconds for processing

      // Wait for the processing bar animation to complete (2 seconds)
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Show success after a short delay (1 second)
      setHqProcessingStage('success');

      // Update stats
      const newStats = {
        ...store.userStats,
        sentToHQ: (store.userStats?.sentToHQ || 0) + 1,
        progressValue: Math.min((store.userStats?.progressValue || 0) + 15, 100)
      };
      store.setUserStats(newStats);

      if (store.addAgentTickets) {
        store.addAgentTickets(1);
      }

      // Hide modal after 1 second
      setTimeout(() => setShowHQProcessingModal(false), 1000);

    } catch (error) {
      console.error("Send to HQ error:", error);
      setHqProcessingStage('error');
      // Optionally hide modal after error
      // setTimeout(() => setShowHQProcessingModal(false), 2000);
    }
  };

  // Delete saved idea
  const handleDeleteIdea = (ideaId) => {
    const updatedIdeas = (store.savedIdeas || []).filter(idea => idea.id !== ideaId);
    store.setSavedIdeas(updatedIdeas);
  };

  // Chat view component
  const ChatView = () => (
    <div className="flex flex-col h-full min-h-[85vh] max-h-[85vh] overflow-hidden">
      <div
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto py-4 space-y-4 px-4 custom-scrollbar" // Added custom-scrollbar class
      >
        <AnimatePresence>
          {(store.conversation || []).map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[85%] ${msg.role === 'user' ? 'order-2' : 'order-1'}`}>
                {msg.role === 'assistant' && (
                  <div className="flex items-center space-x-2 mb-2">
                    <Image src="/agent/agentlogo.png" alt="AI" width={30} height={30} className="rounded-full" />
                    <span className="text-xs text-gray-700">Orvyn AI • {msg.timestamp}</span>
                  </div>
                )}

                <div className={`px-4 py-3 rounded-2xl ${
                  msg.role === 'user'
                    ? 'bg-blue-500 text-white ml-4'
                    : 'bg-gray-200/80 text-gray-700 border text-sm border-gray-300'
                }`}>
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {msg.content}
                  </ReactMarkdown>
                </div>

                {msg.role === 'assistant' && (
                  <div className="flex items-center space-x-2 mt-2 flex-wrap gap-2">
                    {!msg.finalized && (
                      <button
                        onClick={() => handleFinalizeIdea(msg.id)}
                        className="flex items-center space-x-1 px-3 py-1 bg-blue-600 hover:bg-blue-500 rounded-lg text-xs text-white transition-colors"
                      >
                        <FiStar />
                        <span>Finalize Idea</span>
                      </button>
                    )}

                    {msg.finalized && (
                      <button
                        onClick={() => handleBuildCode(msg)}
                        disabled={isLoading}
                        className="flex items-center space-x-1 px-3 py-1 bg-green-600 hover:bg-green-500 rounded-lg text-xs text-white transition-colors disabled:opacity-50"
                      >
                        <FiCode />
                        <span>{isLoading ? 'Building...' : 'Build Code'}</span>
                      </button>
                    )}

                    <button
                      onClick={() => handleSaveIdea(msg)}
                      className="flex glass-dark items-center space-x-1 px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded-lg text-xs text-gray-300 transition-colors"
                    >
                      <FiBookmark />
                      <span>Save</span>
                    </button>

                    <button
                      onClick={() => handleShareIdea(msg)}
                      className="flex glass-light items-center space-x-1 px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded-lg text-xs text-gray-300 transition-colors"
                    >
                      <FiShare2 />
                      <span>Share</span>
                    </button>

                    <button
                      onClick={() => handleSendToHQ(msg)}
                      className="flex glass-blue items-center space-x-1 px-3 py-1 bg-purple-600 hover:bg-purple-500 rounded-lg text-xs text-white transition-colors"
                    >
                      <FiArrowRight />
                      <span>Send to HQ</span>
                    </button>
                  </div>
                )}

                {msg.role === 'user' && (
                  <div className="flex justify-end mt-1">
                    <span className="text-xs text-gray-700">You • {msg.timestamp}</span>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {isTyping && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="flex justify-start"
          >
            <div className="flex items-center space-x-2 mb-2">
              <Image src="/agent/agentlogo.png" alt="AI" width={35} height={35} className="rounded-full" />
            </div>
            <div className="bg-gray-800 rounded-2xl p-4 border border-gray-700"> {/* Removed ml-2 for better alignment */}
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      <div className="py-3 px-1 border-t border-gray-700">
        <form onSubmit={sendMessage} className="flex items-center space-x-3">
          <div className="flex-1 relative">
            <input
              ref={inputRef}
              type="text"
              onChange={handleInputChange}
              placeholder="Describe your app idea..."
              className="w-full bg-gray-100/80 text-black placeholder-gray-400 rounded-xl px-4 py-3 pr-12 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-pink-200 focus:border-transparent transition-all"
              disabled={isLoading}
            />
            <motion.button
              type="submit"
              disabled={!hasInputText || isLoading}
              className="absolute right-2 top-1/2 transform -translate-y-1/2 w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center text-white disabled:opacity-50 disabled:cursor-not-allowed"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <FiSend className="w-4 h-4" />
              )}
            </motion.button>
          </div>
        </form>
      </div>
    </div>
  );

  // MyGround view component
  const MyGroundView = () => {
    const stats = store.userStats || {};
    const ideas = store.savedIdeas || [];

    return (
      <div className="p-4 h-full overflow-y-auto custom-scrollbar"> {/* Added custom-scrollbar */}
        <div className="mb-6">
          <h2 className="text-xl font-bold text-black mb-4">MyGround</h2>

          <div className="mb-4">
            <div className="flex justify-between text-sm text-gray-800 mb-2">
              <span>Creator Level</span>
              <span>{stats.progressValue || 0}%</span>
            </div>
            <div className="h-3 bg-white rounded-xs overflow-hidden">
              <motion.div
                className="h-full bg-black rounded-sm"
                initial={{ width: 0 }}
                animate={{ width: `${stats.progressValue || 0}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-gray-800 glass-light p-3 rounded-lg text-center border border-gray-700">
              <FiZap className="text-blue-500 mx-auto mb-1" />
              <div className="text-black font-bold">{stats.totalIdeas || 0}</div>
              <div className="text-xs text-gray-800">Ideas</div>
            </div>
            <div className="bg-gray-800 glass-light p-3 rounded-lg text-center border border-gray-700">
              <FiShare2 className="text-purple-500 mx-auto mb-1" />
              <div className="text-black font-bold">{stats.sharedCount || 0}</div>
              <div className="text-xs text-gray-800">Shared</div>
            </div>
            <div className="bg-gray-800 glass-light p-3 rounded-lg text-center border border-gray-700">
              <FiArrowRight className="text-green-500 mx-auto mb-1" />
              <div className="text-black font-bold">{stats.sentToHQ || 0}</div>
              <div className="text-xs text-gray-800">Sent to HQ</div>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-semibold text-black mb-3">Saved Ideas</h3>
          {ideas.length === 0 ? (
            <div className="text-center py-8 text-gray-800">
              <FiBookmark className="mx-auto text-3xl mb-2 opacity-50" />
              <p>No saved ideas yet</p>
              <p className="text-sm">Start creating to build your portfolio!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {ideas.map((idea) => (
                <motion.div
                  key={idea.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-gray-800 glass p-4 rounded-lg border border-gray-700"
                >
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="text-black font-medium text-sm">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {idea.title}
                      </ReactMarkdown>
                    </h4>
                    <button
                      onClick={() => handleDeleteIdea(idea.id)}
                      className="text-red-500 ml-3 transition-colors"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="text-gray-700 text-xs mb-2 markdown-content">
                    {/* Apply ReactMarkdown to idea.content */}
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {idea.content.substring(0, 250) + (idea.content.length > 250 ? '...' : '')}
                    </ReactMarkdown>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-500">{idea.timestamp}</span>
                    <div className="flex space-x-2 overflow-x-auto max-w-[60%] scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-gray-900">
                      {idea.tags.map((tag) => (
                        <span
                          key={tag}
                          className={`px-2 py-1 text-xs rounded whitespace-nowrap ${
                            tag === 'Finalized' ? 'bg-green-600 text-white' : 'bg-blue-500/20 text-blue-500'
                          }`}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  // Download modal component
  const DownloadModal = () => (
    <AnimatePresence>
      {showDownloadModal && (
        <motion.div
          className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowDownloadModal(false);
            }
          }}
        >
          <motion.div
            className="bg-gray-800 glass-light p-6 rounded-lg max-w-[90%] w-[400px] text-black"
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0.8 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold mb-2 text-black">Code Generated Successfully!</h3>
            <p className="text-sm text-gray-800 mb-4">
              Your app code is ready to download as a complete HTML file.
            </p>

            <div className="flex justify-center gap-3">
              <button
                onClick={handleDownloadCode}
                className="flex items-center space-x-1 px-4 py-2 bg-[#9174e8] hover:bg-[#9A80EB]/90 rounded-lg text-sm text-white transition-colors"
              >
                <FiDownload />
                <span>Download Code</span>
              </button>
              <button
                onClick={() => setShowDownloadModal(false)}
                className="flex items-center space-x-1 px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm text-gray-300 transition-colors"
              >
                <FiX />
                <span>Close</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  // HQ Processing Modal component
  const HQProcessingModal = () => (
    <AnimatePresence>
      {showHQProcessingModal && (
        <motion.div
          className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="bg-gray-800 p-6 rounded-lg max-w-sm w-full text-white text-center"
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0.8 }}
          >
            {hqProcessingStage === 'processing' && (
              <>
                <FiLoader className="w-10 h-10 mx-auto mb-4 text-blue-500 animate-spin" />
                <h3 className="text-lg font-semibold mb-2">Processing Idea...</h3>
                <p className="text-sm text-gray-300 mb-4">Preparing your idea for Orvyn HQ.</p>
                <div className="h-2 bg-gray-700 rounded-full overflow-hidden w-full">
                  <div
                    ref={hqProgressBarRef}
                    className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                    style={{ width: '0%' }} // Initial width
                  ></div>
                </div>
              </>
            )}
            {hqProcessingStage === 'sending' && (
              <>
                <FiSend className="w-10 h-10 mx-auto mb-4 text-purple-500 animate-pulse" />
                <h3 className="text-lg font-semibold mb-2">Sending to HQ...</h3>
                <p className="text-sm text-gray-300">Almost there!</p>
              </>
            )}
            {hqProcessingStage === 'success' && (
              <>
                <FiCheckCircle className="w-10 h-10 mx-auto mb-4 text-green-500" />
                <h3 className="text-lg font-semibold mb-2">Idea Sent!</h3>
                <p className="text-sm text-gray-300">Your idea has been successfully sent to Orvyn HQ.</p>
              </>
            )}
            {hqProcessingStage === 'error' && (
              <>
                <FiX className="w-10 h-10 mx-auto mb-4 text-red-500" />
                <h3 className="text-lg font-semibold mb-2">Failed!</h3>
                <p className="text-sm text-gray-300">There was an issue sending your idea. Please try again.</p>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  // Main render
  return (
    <div className="text-black flex flex-col max-w-7xl mx-auto min-h-screen relative">
        <div className="fixed top-0 inset-0 -z-10">
            <Image
              src="/background.svg"
              alt="Background"
              layout="fill"
              objectFit="cover"
              priority
              className='opacity-100'
            />
        </div>
      {/* Header */}
      <motion.div
        className="py-3 border-b border-white sticky top-0 z-10" // Kept header background
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
      >
        <div className="flex items-center justify-between px-4">
          <div>
            <h1 className="text-xl font-semibold text-black">Orvyn</h1>
            <p className="text-xs text-gray-700">AI-Powered App Generation</p>
          </div>
          <div className="flex items-center space-x-2">
            <FiTrendingUp className="text-green-500" />
            <span className="text-xs text-gray-800">
              {store.userStats?.progressValue || 0}% Level
            </span>
          </div>
        </div>

        {/* Navigation */}
        <div className="justify-around mt-2 hidden">
          {[
            { id: 'chat', icon: FiHome, label: 'Generate' },
            // { id: 'myground', icon: FiUser, label: 'MyGround' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setCurrentView(tab.id)}
              className={`flex gap-1.5 items-center py-2 px-4 rounded-lg transition-all ${
                currentView === tab.id
                  ? 'bg-blue-500 text-white'
                  : 'text-gray-800 hover:text-gray-300 hover:bg-gray-700'
              }`}
            >
              <tab.icon className="w-5 h-5 mb-1" />
              <span className="text-xs">{tab.label}</span>
            </button>
          ))}
        </div>
      </motion.div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden "> 
        <AnimatePresence mode="wait">
          {currentView === 'chat' && (
            <motion.div
              key="chat"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="h-full"
            >
              <ChatView /></motion.div>
          )}

          {currentView === 'myground' && (
            <motion.div
              key="myground"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="h-full"
            >
              <MyGroundView />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Modals */}
      <DownloadModal />
      <HQProcessingModal />
      <div className='h-20'/>
    </div>
  );
};

export default Orvyn;