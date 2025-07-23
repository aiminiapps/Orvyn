'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiZap, // For AI power icon
  FiCopy, // For copy button
  FiArrowRight, // For a subtle prompt icon
  FiChevronLeft, // For a back button
  FiLoader // For loading spinner
} from 'react-icons/fi';
import Image from 'next/image';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useStore } from '@/lib/storage'; // Assuming this path is correct for your Zustand store

// Sample creative ideas (you can expand this list)
const sampleIdeas = [
  {
    id: 'random_001',
    title: 'EchoBloom - AI Plant Care Assistant',
    description: 'An AI-powered app that identifies plant diseases from photos, suggests remedies, and provides personalized watering schedules based on plant type and local weather.',
    tags: ['AI', 'Mobile App', 'Gardening'],
  },
  {
    id: 'random_002',
    title: 'ChronoQuest - Time-Travel Roguelike',
    description: 'A pixel-art roguelike game where players explore procedurally generated levels across different historical eras. Dying sends you to a new era with permanent upgrades but resets your progress.',
    tags: ['Game', 'Roguelike', 'Pixel Art'],
  },
  {
    id: 'random_003',
    title: 'DreamForge - Collaborative Story Creator',
    description: 'A web platform where users can collaboratively write stories. AI assists by suggesting plot twists, character arcs, and descriptive paragraphs based on user input.',
    tags: ['Web App', 'AI', 'Writing', 'Community'],
  },
  {
    id: 'random_004',
    title: 'SonicCanvas - Generative Music Visualizer',
    description: 'An interactive app that creates unique, evolving visual art in real-time based on audio input (microphone or uploaded music files). Users can customize visual styles.',
    tags: ['Art', 'Music', 'Visualization', 'Generative'],
  },
  {
    id: 'random_005',
    title: 'MindMesh - Personalized Learning Paths',
    description: 'An educational app that uses AI to assess a user\'s learning style and current knowledge, then generates a custom learning path with recommended resources (articles, videos, quizzes).',
    tags: ['Education', 'AI', 'Personalization', 'Mobile'],
  },
];

function DataCenterHome() {
  const [randomIdeas, setRandomIdeas] = useState([]);
  const [selectedIdeaForExplanation, setSelectedIdeaForExplanation] = useState(null); // The idea object
  const [aiExplanation, setAiExplanation] = useState(null); // AI's detailed response
  const [isLoading, setIsLoading] = useState(false);
  const aiResponseContainerRef = useRef(null);

  const store = useStore(); // Access your Zustand store

  // Function to get a subset of random ideas
  const getRandomSubset = (arr, num) => {
    const shuffled = [...arr].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, num);
  };

  useEffect(() => {
    // Load a few random ideas on component mount
    setRandomIdeas(getRandomSubset(sampleIdeas, 3)); // Display 3 random ideas
  }, []);

  // Effect to scroll to the AI response when it appears
  useEffect(() => {
    if (aiExplanation && aiResponseContainerRef.current) {
      aiResponseContainerRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [aiExplanation]);

  const handleExplainWithAI = async (idea) => {
    setSelectedIdeaForExplanation(idea);
    setAiExplanation(null); // Clear previous explanation
    setIsLoading(true);

    try {
      const prompt = `Explain the following app/game concept in detail, focusing on:
- Core concept and unique selling proposition
- Target audience and use cases
- Key features (3-5 main features)
- Technical requirements and suggested tech stack (briefly)
- Monetization strategies
- UI/UX considerations

Concept: "${idea.title}: ${idea.description}"`;

      const apiMessages = [
        {
          role: "system",
          content: `You are QuantumGround AI, an expert app and game concept explainer. Provide detailed, structured analysis for given ideas.`
        },
        {
          role: "user",
          content: prompt
        }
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
        setAiExplanation({
          content: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          id: `ai_exp_${Date.now()}`
        });

        // Optionally, add this detailed explanation to the global store's savedIdeas
        // Or update the existing idea in the store with the detailed content.
        // For simplicity, we'll just show it on this page. If you want to save it,
        // you'd typically save the prompt and response as a 'chat' or a 'detailed_idea' entry.
        // Let's update the idea if it exists, or add it if it's a new one based on sample.
        const existingIdeaIndex = store.savedIdeas.findIndex(si => si.id === idea.id);
        if (existingIdeaIndex > -1) {
          const updatedIdeas = [...store.savedIdeas];
          updatedIdeas[existingIdeaIndex] = {
            ...updatedIdeas[existingIdeaIndex],
            detailedContent: data.reply, // Add the detailed content
            finalized: true, // Mark as explained/finalized
            timestamp: new Date().toLocaleDateString(),
          };
          store.setSavedIdeas(updatedIdeas);
        } else {
            // If it's a sample idea not yet in savedIdeas, add it.
            const newIdea = {
                id: `explained_idea_${Date.now()}`, // Give a new ID or use the original sample ID
                content: idea.description, // Original short description
                detailedContent: data.reply, // The full AI explanation
                title: idea.title,
                timestamp: new Date().toLocaleDateString(),
                tags: [...idea.tags, 'AI Explained', 'Finalized'],
                finalized: true,
                users: Math.floor(Math.random() * 10000) + 500, // Random users count
            };
            store.setSavedIdeas([...(store.savedIdeas || []), newIdea]);
        }


        // Update user stats (if applicable)
        const newStats = {
          ...store.userStats,
          totalIdeas: (store.userStats?.totalIdeas || 0) + 1, // Treat explanation as a "new" idea completion
          progressValue: Math.min((store.userStats?.progressValue || 0) + 10, 100)
        };
        store.setUserStats(newStats);

      } else {
        setAiExplanation({
          content: "Sorry, I couldn't explain this idea in detail. Please try again!",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          id: `ai_exp_error_${Date.now()}`
        });
      }
    } catch (error) {
      console.error("API Error:", error);
      setAiExplanation({
        content: "An error occurred while connecting to the AI. Please check your internet and try again!",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        id: `ai_exp_fail_${Date.now()}`
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyPrompt = (idea) => {
    const promptText = `${idea.title}: ${idea.description}`;
    navigator.clipboard.writeText(promptText)
      .then(() => {
        // You could add a small toast notification here
        console.log('Prompt copied to clipboard:', promptText);
      })
      .catch((err) => {
        console.error('Failed to copy prompt:', err);
      });
  };

  const handleGoBack = () => {
    setSelectedIdeaForExplanation(null);
    setAiExplanation(null);
    setIsLoading(false);
    // Optionally, re-shuffle random ideas
    setRandomIdeas(getRandomSubset(sampleIdeas, 3));
  };


  return (
    <div className="h-full min-h-screen flex flex-col items-center justify-start text-white relative overflow-hidden">
      {/* Main Content Area */}
      <div className="relative z-10 flex-1 flex flex-col items-center w-full max-w-md mx-auto py-4">
        {selectedIdeaForExplanation ? (
          // AI Explanation View
          <motion.div
            key="explanation-view"
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '-100%' }}
            transition={{ type: 'spring', stiffness: 100, damping: 20 }}
            className="w-full flex flex-col items-center"
          >
            <button
              onClick={handleGoBack}
              className="self-start mb-4 text-gray-300 hover:text-white flex items-center transition-colors"
            >
              <FiChevronLeft className="mr-1" /> Back to Ideas
            </button>
            <h2 className="text-2xl font-bold text-white mb-4 text-center">
                {selectedIdeaForExplanation.title}
            </h2>

            {isLoading ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="flex justify-center items-center h-48"
              >
                <div className="bg-gray-800 rounded-2xl p-6 border border-gray-700">
                  <div className="flex space-x-2">
                    <div className="w-4 h-4 bg-blue-500 rounded-full animate-bounce"></div>
                    <div className="w-4 h-4 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0.15s' }}></div>
                    <div className="w-4 h-4 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.3s' }}></div>
                  </div>
                  <p className="mt-4 text-gray-400 text-sm">Generating detailed analysis...</p>
                </div>
              </motion.div>
            ) : (
              aiExplanation && (
                <motion.div
                  key={aiExplanation.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                  className="bg-gray-800 p-6 rounded-2xl border border-gray-700 shadow-xl w-full max-w-md mx-auto mb-4 custom-scrollbar overflow-y-auto max-h-[70vh]"
                  ref={aiResponseContainerRef}
                >
                  <div className="flex items-center space-x-3 mb-3">
                    <Image src="/agent/agentlogo.png" alt="AI" width={35} height={35} className="rounded-full" />
                    <span className="text-sm text-gray-400">QuantumGround AI • {aiExplanation.timestamp}</span>
                  </div>
                  <div className="text-gray-200 text-base leading-relaxed markdown-content">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {aiExplanation.content}
                    </ReactMarkdown>
                  </div>
                  {/* Optional: Add a 'Save to MyGround' button here if explanation is good */}
                </motion.div>
              )
            )}
          </motion.div>
        ) : (
          // Random Idea Cards View
          <motion.div
            key="ideas-view"
            initial={{ opacity: 0, x: '-100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ type: 'spring', stiffness: 100, damping: 20 }}
            className="w-full"
          >
            <div className="grid grid-cols-1 gap-4 mb-6">
              {randomIdeas.map((idea) => (
                <motion.div
                  key={idea.id}
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: randomIdeas.indexOf(idea) * 0.1 }}
                  className="bg-gray-800 glass p-5 rounded-2xl border border-gray-700 shadow-lg flex flex-col justify-between"
                >
                  <div>
                    <h3 className="text-xl font-semibold text-white mb-2">{idea.title}</h3>
                    <p className="text-gray-300 text-sm mb-3 line-clamp-3">{idea.description}</p>
                    <div className="flex flex-wrap gap-2 mb-4">
                      {idea.tags.map((tag) => (
                        <span key={tag} className="text-xs px-2 py-1 rounded-full bg-blue-900 text-blue-300">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2 mt-auto">
                    <motion.button
                      onClick={() => handleExplainWithAI(idea)}
                      className="flex-1 bg-blue-600 text-white rounded-lg px-4 py-3 flex items-center justify-center text-sm font-medium hover:from-purple-700 hover:to-blue-700 transition-all shadow-md"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <FiZap className="mr-2" /> Explain with AI
                    </motion.button>
                    <motion.button
                      onClick={() => handleCopyPrompt(idea)}
                      className="flex-shrink-0 glass-light bg-gray-700 text-gray-200 rounded-lg px-4 py-3 flex items-center justify-center text-sm font-medium hover:bg-gray-600 transition-all shadow-md"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <FiCopy className="mr-2" /> Copy Prompt
                    </motion.button>
                  </div>
                </motion.div>
              ))}
            </div>
            <motion.button
              onClick={() => setRandomIdeas(getRandomSubset(sampleIdeas, 3))} // Get new random ideas
              className="w-full glass-dark bg-gray-700 text-gray-200 rounded-xl px-5 py-3 flex items-center justify-center text-lg font-medium hover:bg-gray-600 transition-all shadow-lg"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <FiArrowRight className="mr-2" /> Show New Ideas
            </motion.button>
          </motion.div>
        )}
      </div>
      <div className='h-20'/>
    </div>
  );
}

export default DataCenterHome;