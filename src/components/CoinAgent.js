'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiSearch,
  FiGrid,
  FiList,
  FiUsers,
  FiZap,
  FiLoader,
  FiCheckCircle,
  FiEdit3, 
  FiCopy, 
  FiStar, 
  FiShare2, 
  FiExternalLink 
} from 'react-icons/fi';
import { IoCloseCircleOutline } from "react-icons/io5";

import { useStore } from '@/lib/storage';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm'; 
import { MdAutoFixHigh } from "react-icons/md";
import Image from 'next/image';
import Link from 'next/link';


const QuantumGallery = () => {
  const [viewMode, setViewMode] = useState('grid');
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProject, setSelectedProject] = useState(null);
  const [aiInsightLoading, setAiInsightLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Zustand store
  const { savedIdeas, setSavedIdeas } = useStore(); // Added setSavedIdeas for potential updates

  // --- Utility Functions ---

  // Generate a random users count and store it with the idea
  const projects = savedIdeas.map((idea) => ({
    ...idea,
    // Only assign users if not already present to keep it consistent after initial load
    users: idea.users || Math.floor(Math.random() * 10000) + 500,
  }));

  // Filter and search logic
  const filteredProjects = projects.filter((project) => {
    const matchesFilter =
      filter === 'all' ||
      (filter === 'finalized' && project.finalized) ||
      (filter === 'draft' && !project.finalized);

    const matchesSearch =
      project.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      project.content.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  // Handle AI Insight Generation
  const generateAIInsight = useCallback(async (project) => {
    setAiInsightLoading(true);
    try {
      const response = await fetch("/api/agent", { // Using the same /api/agent route
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            {
              role: "system",
              content: `You are QuantumGround AI. Provide a concise, engaging summary or key insight (2-3 sentences) about the following app/game concept. Focus on its core value proposition or a unique aspect. Respond directly, without greetings or conversational filler.
              Example: "This revolutionary app redefines personal finance by integrating AI-driven budgeting with seamless investment tracking, making wealth management accessible to everyone."`
            },
            {
              role: "user",
              content: `Summarize this idea: ${project.content}`
            }
          ]
        }),
      });

      if (!response.ok) throw new Error("Failed to generate AI insight.");

      const data = await response.json();
      const insight = data?.reply || "Could not generate insight.";

      // Update the specific project with the new insight
      const updatedProjects = savedIdeas.map(item =>
        item.id === project.id ? { ...item, aiInsight: insight } : item
      );
      setSavedIdeas(updatedProjects); // Update the store
      setSelectedProject(prev => prev ? { ...prev, aiInsight: insight } : null); // Update modal if open

    } catch (error) {
      console.error("Error generating AI insight:", error);
      alert("Failed to generate AI insight. Please try again.");
    } finally {
      setAiInsightLoading(false);
    }
  }, [savedIdeas, setSavedIdeas]); // Depend on savedIdeas and setSavedIdeas

  // Handle copy to clipboard
  const copyToClipboard = useCallback((text) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, []);

  // --- Components ---

  // Project Card Component
  const ProjectCard = ({ project, onClick }) => (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      whileHover={{ y: -5, scale: 1.02 }}
      onClick={() => onClick(project)}
      className="glass-light rounded-xl border border-gray-700 overflow-hidden cursor-pointer group hover:border-purple-500/50 transition-all duration-300 shadow-lg hover:shadow-purple-500/20"
    >
      <div className="relative h-32 bg-gradient-to-br from-purple-900/30 to-blue-900/30 overflow-hidden">
        <motion.div
          className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-10 transition-opacity duration-300"
          initial={{ scale: 1.2, rotate: -5 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
        {/* Tag Badge */}
        <div className="absolute top-3 left-3 z-10">
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${
              project.finalized
                ? 'bg-green-600/30 text-green-300 border border-green-600/50'
                : 'bg-blue-600/30 text-blue-300 border border-blue-600/50'
            }`}
          >
            {project.finalized ? 'Finalized' : 'Draft'}
          </span>
        </div>
        {/* Placeholder for a subtle icon or graphic representing the project type */}
        <div className="absolute bottom-3 right-3 text-white/20 text-3xl">
          {project.finalized ? <FiZap /> : <FiEdit3 />}
        </div>
      </div>

      {/* Project Info */}
      <div className="p-4">
        <h3 className="font-semibold text-white text-lg mb-2 group-hover:text-purple-400 transition-colors line-clamp-2">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
          {project.title}
          </ReactMarkdown>
        </h3>
        <p className="text-gray-400 text-xs font-thin line-clamp-2 mb-3">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {`${project.content.substring(0, 100)}...`}
          </ReactMarkdown>
        </p>

        {/* Stats Row */}
        <div className="flex items-center justify-between text-xs text-gray-400">
          <div className="flex items-center space-x-1">
            <FiUsers className="w-4 h-4 text-blue-400" />
            <span className="font-medium text-white">{(project.users / 1000).toFixed(1)}k Users</span>
          </div>
          <span className="text-gray-500">{project.timestamp}</span>
        </div>
      </div>
    </motion.div>
  );

  // Project Detail Modal
  const ProjectModal = ({ project, onClose }) => (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-gray-900 rounded-xl border border-gray-700 max-w-lg w-full max-h-[90vh] overflow-y-auto custom-scrollbar shadow-2xl"
      >
        {/* Header */}
        <div className="p-5 border-b border-gray-800 bg-gray-800/50 sticky top-0 backdrop-blur-md z-10">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-xl font-bold text-white mb-1">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {project.title}
              </ReactMarkdown>
              </h2>
              <p className="text-sm text-gray-400">{project.finalized ? 'Finalized Project' : 'Draft Idea'}</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-700 rounded-full text-gray-400 hover:text-white transition-colors"
            >
              <IoCloseCircleOutline className="size-9" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-5">
          {/* Stats */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-gray-800 p-4 rounded-lg flex items-center justify-center space-x-3 border border-gray-700">
              <FiUsers className="text-blue-400 w-6 h-6" />
              <div>
                <div className="text-blue-400 font-bold text-xl">{(project.users / 1000).toFixed(1)}k</div>
                <div className="text-xs text-gray-400">Potential Users</div>
              </div>
            </div>
            <div className="bg-gray-800 p-4 rounded-lg flex items-center justify-center space-x-3 border border-gray-700">
              {project.finalized ? <FiZap className="text-green-400 w-6 h-6" /> : <FiEdit3 className="text-yellow-400 w-6 h-6" />}
              <div>
                <div className="text-white font-bold text-xl">{project.finalized ? 'Finalized' : 'Draft'}</div>
                <div className="text-xs text-gray-400">Status</div>
              </div>
            </div>
          </div>

          {/* AI Generated Insight */}
          <div className="mb-6 bg-gray-800 p-4 rounded-lg border border-gray-700">
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-white font-medium flex items-center space-x-2">
                <FiZap className="text-purple-400" />
                <span>AI Insight</span>
              </h3>
              <button
                onClick={() => generateAIInsight(project)}
                disabled={aiInsightLoading}
                className="flex items-center space-x-1 px-3 py-1 bg-purple-600 hover:bg-purple-500 rounded-md text-xs text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {aiInsightLoading ? (
                  <FiLoader className="animate-spin" />
                ) : (
                  <FiEdit3 />
                )}
                <span>{aiInsightLoading ? 'Generating...' : 'Generate Insight'}</span>
              </button>
            </div>
            <div className="text-gray-300 text-sm leading-relaxed markdown-content">
              {project.aiInsight ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {project.aiInsight}
                </ReactMarkdown>
              ) : (
                <p className="text-gray-500">Click "Generate Insight" to get an AI-powered summary of this project.</p>
              )}
            </div>
          </div>

          {/* Full Description */}
          <div className="mb-6">
            <h3 className="text-white font-medium mb-2 flex items-center space-x-2">
              <FiExternalLink className="text-orange-400" />
              <span>Full Description</span>
            </h3>
            <div className="text-gray-300 text-sm leading-relaxed markdown-content">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {project.content}
              </ReactMarkdown>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-3 justify-center border-t border-gray-800 pt-5">
            <button
              onClick={() => copyToClipboard(project.content)}
              className="flex items-center space-x-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm text-white transition-colors"
            >
              {copied ? <FiCheckCircle className="text-green-400" /> : <FiCopy />}
              <span>{copied ? 'Copied!' : 'Copy Content'}</span>
            </button>
            <button className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm text-white transition-colors">
              <FiShare2 />
              <span>Share Project</span>
            </button>
            <button className="flex items-center space-x-2 px-4 py-2 bg-green-600 hover:bg-green-500 rounded-lg text-sm text-white transition-colors">
              <FiStar />
              <span>Favorite</span>
            </button>
          </div>
        </div>
        <div className='h-20'/>
      </motion.div>
    </motion.div>
  );

  return (
    <div className="h-full text-white flex flex-col">
      {/* Header */}
      <div className="border-b border-gray-800 sticky top-0 z-20">
        <div className="flex items-center justify-between mb-4 px-2 pt-4">
          <div>
            <h1 className="text-2xl font-extrabold text-white">Project Gallery</h1>
            <p className="text-sm text-gray-400">Discover and manage your brilliant ideas</p>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
              className="p-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors text-gray-300"
              title={viewMode === 'grid' ? 'Switch to List View' : 'Switch to Grid View'}
            >
              {viewMode === 'grid' ? <FiList className="w-5 h-5" /> : <FiGrid className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-4 px-4">
          <FiSearch className="absolute left-7 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search projects by title or content..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-gray-800 text-white placeholder-gray-500 rounded-xl pl-12 pr-4 py-3 border border-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
          />
        </div>

        {/* Filters */}
        <div className="flex space-x-3 overflow-x-auto pb-4 px-4 scrollbar-hide"> {/* scrollbar-hide if you have custom CSS */}
          {[
            { id: 'all', label: 'All Projects', icon: FiGrid },
            { id: 'finalized', label: 'Finalized', icon: FiZap },
            { id: 'draft', label: 'Drafts', icon: FiEdit3 },
          ].map((filterOption) => (
            <motion.button
              key={filterOption.id}
              onClick={() => setFilter(filterOption.id)}
              whileTap={{ scale: 0.95 }}
              className={`flex items-center space-x-2 px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap border ${
                filter === filterOption.id
                  ? 'bg-blue-600 text-white border-transparent shadow-md shadow-purple-500/30'
                  : 'bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700 border-gray-700'
              }`}
            >
              <filterOption.icon className="w-4 h-4" />
              <span>{filterOption.label}</span>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Projects Grid/List */}
      <div className="flex-1 overflow-y-auto py-6 px-2 custom-scrollbar">
        {filteredProjects.length === 0 ? (
          <div className="text-center py-12">
            <Image src='/agent/agentlogo.png' alt='logo' width={100} height={100} className='mx-auto my-4'/>
            <h3 className="text-xl font-bold text-white mb-3">No Projects Found</h3>
            <p className="text-gray-400 mb-6 max-w-sm mx-auto">
              It seems there are no projects matching your criteria. Start generating new ideas or adjust your filters!
            </p>
            <Link href='/?tab=SPAI'>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="bg-gradient-to-r from-purple-600 to-blue-600 text-white px-8 py-4 rounded-xl font-semibold text-lg shadow-lg hover:shadow-purple-500/40 transition-all"
            >
              Create Your First Project
            </motion.button>
            </Link>
          </div>
        ) : (
          <motion.div
            layout
            className={`grid gap-6 ${viewMode === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'}`}
          >
            <AnimatePresence>
              {filteredProjects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  onClick={setSelectedProject}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      {/* Project Detail Modal */}
      <AnimatePresence>
        {selectedProject && (
          <ProjectModal
            project={selectedProject}
            onClose={() => setSelectedProject(null)}
          />
        )}
      </AnimatePresence>
      <div className='h-20'/>
    </div>
  );
};

export default QuantumGallery;