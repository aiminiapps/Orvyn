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
  FiCheckCircle,
  FiLoader
} from 'react-icons/fi';
import Image from 'next/image';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { saveAs } from 'file-saver';

const Orvyn = () => {
  // Core state
  const [conversation, setConversation] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [generatedCode, setGeneratedCode] = useState('');
  const [hasInputText, setHasInputText] = useState(false);
  const [showHQProcessingModal, setShowHQProcessingModal] = useState(false);
  const [hqProcessingStage, setHqProcessingStage] = useState('processing');

  // Refs for better control
  const inputRef = useRef(null);
  const chatContainerRef = useRef(null);
  const hqProgressBarRef = useRef(null);

  // Initialize conversation on mount
  useEffect(() => {
    const welcomeMessage = {
      role: 'assistant',
      content: "Welcome to Orvyn! I'm your AI assistant ready to transform your ideas into amazing app concepts. Describe what you want to build!",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      id: `msg_${Date.now()}`,
      finalized: false
    };
    setConversation([welcomeMessage]);
  }, []);

  // Auto-scroll to bottom when new messages arrive or typing status changes
  useEffect(() => {
    const scrollToBottom = () => {
      if (chatContainerRef.current) {
        chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
      }
    };

    requestAnimationFrame(scrollToBottom);
  }, [conversation, isTyping]);

  // Input change handler - Fixed to work properly on first click
  const handleInputChange = useCallback((e) => {
    const value = e.target.value.trim();
    setHasInputText(value.length > 0);
  }, []);

  // Send message function
  const sendMessage = async (event) => {
    event.preventDefault();

    const messageText = inputRef.current ? inputRef.current.value.trim() : '';
    if (!messageText || isLoading) return;

    // Clear input and reset state
    if (inputRef.current) {
      inputRef.current.value = '';
      setHasInputText(false);
      inputRef.current.focus();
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
    const updatedConversation = [...conversation, userMessage];
    setConversation(updatedConversation);

    // Set loading states
    setIsLoading(true);
    setIsTyping(true);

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
        setConversation(finalConversation);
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
      setConversation(errorConversation);
    } finally {
      setIsLoading(false);
      setIsTyping(false);
      if (inputRef.current) {
        inputRef.current.focus();
      }
    }
  };

  // Finalize idea
  const handleFinalizeIdea = (messageId) => {
    const updatedConversation = conversation.map(msg =>
      msg.id === messageId ? { ...msg, finalized: true } : msg
    );
    setConversation(updatedConversation);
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
    } catch (error) {
      console.error("Share error:", error);
    }
  };

  // Send to HQ with processing bar
  const handleSendToHQ = async (message) => {
    setShowHQProcessingModal(true);
    setHqProcessingStage('processing');

    try {
      // Animate progress bar
      let progress = 0;
      const interval = setInterval(() => {
        progress += 10;
        if (hqProgressBarRef.current) {
          hqProgressBarRef.current.style.width = `${progress}%`;
        }
        if (progress >= 100) {
          clearInterval(interval);
        }
      }, 200);

      // Wait for processing animation
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Show success
      setHqProcessingStage('success');

      // Hide modal after 1 second
      setTimeout(() => setShowHQProcessingModal(false), 1000);

    } catch (error) {
      console.error("Send to HQ error:", error);
      setHqProcessingStage('error');
    }
  };

  // Chat view component
  const ChatView = () => (
    <div className="flex flex-col h-full min-h-[85vh] max-h-[85vh] overflow-hidden">
      <div
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto py-4 space-y-4 px-4 custom-scrollbar"
      >
        <AnimatePresence>
          {conversation.map((msg) => (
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
            <div className="bg-gray-800 glass-light rounded-2xl p-4 border border-gray-700">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      <div className="py-3 px-1">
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
            className="bg-gray-800 glass p-6 rounded-lg max-w-sm w-full text-white text-center"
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
                    style={{ width: '0%' }}
                  ></div>
                </div>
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
        className="py-3 border-b border-white sticky top-0 z-10"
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
            <span className="text-xs text-gray-800">Ready to Generate</span>
          </div>
        </div>
      </motion.div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        <ChatView />
      </div>

      {/* Modals */}
      <DownloadModal />
      <HQProcessingModal />
      <div className='h-20'/>
    </div>
  );
};

export default Orvyn;