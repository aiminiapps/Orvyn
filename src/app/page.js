'use client';

import { useEffect, useState, Suspense, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { useStore } from '@/lib/storage';
import { useTelegram } from '@/lib/useTelegram';
import CustomLoader from '@/components/Loader';
import BottomNav from '@/components/BottomNav';
import CoinAgent from '@/components/CoinAgent';
import Agent from '@/components/Agent';
import AiNews from '@/components/AiNews';
import TaskCenter from '@/components/TaskCenter';
import InviteCenter from '@/components/InviteCenter';
import DataCenterHome from '@/components/DataCenterHome';
import { GoTasklist,GoPersonAdd,GoIssueReopened } from "react-icons/go";
import { CheckCircle } from 'lucide-react';
import { FiClock, FiPlay, FiCheckCircle } from 'react-icons/fi';
import { motion } from 'framer-motion';


// Earning Timer Component
const EarningTimer = () => {
  const { earningTimer, startEarningTimer, formatTime, updateEarningTimer } = useStore();

  // Synchronize timer state on mount
  useEffect(() => {
    let intervalId;
    if (earningTimer.isActive && earningTimer.startTimestamp) {
      const duration = 6 * 60 * 60; // 6 hours in seconds

      intervalId = setInterval(() => {
        const elapsedSeconds = Math.floor((Date.now() - earningTimer.startTimestamp) / 1000);
        const newTimeRemaining = Math.max(duration - elapsedSeconds, 0);

        if (newTimeRemaining === 0 && !earningTimer.hasAwardedPoints) {
          updateEarningTimer(); // Let Zustand handle point awarding and timer reset
          clearInterval(intervalId);
        } else if (newTimeRemaining > 0) {
          // Manually update time remaining in store if needed, or rely on updateEarningTimer
          // For a smooth UI update here, we might need a local state if useStore doesn't trigger fast enough
          // However, assuming updateEarningTimer or timeRemaining in store updates frequently enough for UI
        }
      }, 1000); // Update every second
    }

    return () => clearInterval(intervalId);
  }, [earningTimer.isActive, earningTimer.startTimestamp, earningTimer.hasAwardedPoints, updateEarningTimer]);

  // Calculate progress percentage for the rectangular bar
  const totalDuration = 6 * 60 * 60; // 6 hours
  const progressPercentage = earningTimer.isActive
    ? ((totalDuration - earningTimer.timeRemaining) / totalDuration) * 100
    : 0;

  // Determine button state and text
  let buttonText = 'Start Earning';
  let buttonIcon = <FiPlay className="mr-2" />;
  let buttonDisabled = false;
  let buttonClass = 'bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700';

  if (earningTimer.isActive) {
    buttonText = 'Earning in Progress';
    buttonIcon = <FiClock className="mr-2 animate-pulse" />;
    buttonDisabled = true;
    buttonClass = 'bg-gray-700 cursor-not-allowed'; // Neutral disabled look
  } else if (earningTimer.hasAwardedPoints) {
    buttonText = 'Points Awarded!';
    buttonIcon = <FiCheckCircle className="mr-2" />;
    buttonDisabled = true; // Stay disabled until a new cycle is ready if applicable
    buttonClass = 'bg-green-600 cursor-not-allowed'; // Success color
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="relative glass p-2 rounded-3xl border mt-3 overflow-hidden text-white min-h-[260px] flex flex-col justify-between items-center"
    >
      {/* Background Pulse Effect - Subtle */}
      <motion.div
        className="absolute inset-0 bg-purple-500/10 rounded-3xl"
        animate={{ scale: [1, 1.03, 1], opacity: [0.1, 0.2, 0.1] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute top-1/2 left-1/2 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl"
        animate={{ x: [-20, 20, -20], y: [-20, 20, -20] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Top Section - Earning Info */}
      <div className="relative z-10 w-full flex items-center justify-between mb-8">
        <div className="flex items-center space-x-3">
          <div>
            <p className="text-gray-300 text-sm">Next Reward</p>
            <h3 className="text-2xl font-bold text-white tracking-wide">3,000 ORVN</h3>
          </div>
        </div>
        <div className="flex glass-blue items-center space-x-2 text-xl font-mono bg-gray-700/50 backdrop-blur-sm px-4 py-2 rounded-xl border border-gray-600">
          <FiClock className="text-blue-400" />
          <span className="text-white">
            {earningTimer.isActive ? formatTime(earningTimer.timeRemaining) : '00:00:00'}
          </span>
        </div>
      </div>

      {/* Unique Rectangular Timeline Bar */}
      <div className="relative glass-dark z-10 w-full bg-gray-700 rounded-full h-4 mb-8 overflow-hidden border border-gray-600 shadow-inner">
        <motion.div
          className="absolute top-0 left-0 h-full bg-blue-600 rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${progressPercentage}%` }}
          transition={{ duration: 1, ease: "linear" }}
        >
          {earningTimer.isActive && progressPercentage > 5 && ( // Show only if some progress
            <div className="absolute right-0 top-1/2 transform -translate-y-1/2 translate-x-1/2">
              <div className="size-4 scale-90 -ml-2 bg-gradient-to-br from-green-400 to-emerald-600 rounded-full border-1 border-white shadow-md flex items-center justify-center">
                <FiClock className="text-white text-xs" />
              </div>
            </div>
          )}
        </motion.div>
        {!earningTimer.isActive && !earningTimer.hasAwardedPoints && (
            <div className="absolute top-0 right-0 h-full bg-white/10 w-[2px] rounded-full"></div>
        )}
      </div>

      {/* CTA Button */}
      <div className="relative z-10 w-full">
        <motion.button
          onClick={() => !earningTimer.isActive && startEarningTimer(totalDuration)}
          disabled={buttonDisabled}
          className={`w-full glass glass-pruple px-8 py-4 text-white font-semibold rounded-xl text-lg shadow-lg transform transition-all duration-300 flex items-center justify-center ${buttonClass} ${buttonDisabled ? 'opacity-60' : 'hover:scale-105 hover:shadow-xl'}`}
          whileHover={{ scale: buttonDisabled ? 1 : 1.05 }}
          whileTap={{ scale: buttonDisabled ? 1 : 0.95 }}
        >
          {buttonIcon}
          <span>{buttonText}</span>
        </motion.button>
      </div>

      {/* Floating Agent Logo (bottom right corner) */}
      <div className="absolute -bottom-4 -right-4 z-0 opacity-20">
        <Image src='/agent/agentlogo.png' alt='agent logo' width={150} height={150} className='rotate-[15deg]' />
      </div>
    </motion.div>
  );
};


// User Balance Component
const UserBalance = () => {
  const { spaiPoints, agentTickets } = useStore();
  return (
    <div className="flex gap-3 mb-1">
      <div className="flex-1 glass glass-blue rounded-xl p-2 text-center">
        <div className="text-stone-200 font-medium text-[15px]">ORVN <span className='text-2xl'>{spaiPoints.toLocaleString()}</span></div>
      </div>
      <div className="flex-1 glass glass-pruple rounded-xl p-4 text-center">
        <div className="text-stone-200 font-medium text-[15px]">AI Agent <span className='text-2xl'>{agentTickets.toLocaleString()}</span></div>
      </div>
    </div>
  );
};

// Social Task Component
const SocialTask = () => {
  const { addSpaiPoints, setTwitterFollowCompleted, tasks } = useStore();
  const [completed, setCompleted] = useState(tasks.followX.completed);
  const { hapticFeedback } = useTelegram();

  const handleJoinX = () => {
    if (!completed) {
      setCompleted(true);
      addSpaiPoints(1000);
      setTwitterFollowCompleted(true);
      hapticFeedback('success');
      window.open('https://x.com/ORVNaispace', '_blank');
    }
  };

  return (
    <div className="backdrop-blur-lg glass   rounded-xl p-4 border border-green-400/20 mb-6 border-l-2 border-l-green-500/30 border-r-2 border-r-green-500/30">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-black rounded-lg flex items-center justify-center">
            <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </div>
          <div>
            <h3 className="text-white font-semibold text-[16px]">Join ORVN official X</h3>
            <p className="text-gray-200 text-[13px]">Follow on X for 1,000 ORVN Points</p>
          </div>
        </div>
        <button
          onClick={handleJoinX}
          className={cn(
            'p-2 rounded-lg transition-colors',
            completed ? 'bg-green-600' : 'bg-gray-600 hover:bg-gray-500'
          )}
          disabled={completed}
        >
          {completed ? (
              <CheckCircle/>
          ) : (
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
};

// Navigation Buttons Component
const NavigationButtons = ({ setActiveTab, earningTimer, startEarningTimer }) => {
  const { hapticFeedback } = useTelegram();

  const handleNavClick = (tab) => {
    hapticFeedback('light');
    setActiveTab(tab);
  };

  return (
    <div className="grid grid-cols-4 gap-2 mb-6">
      <button onClick={() => handleNavClick('task')}>
      <div className="glass rounded-xl py-3 flex items-center justify-center ">
          <GoTasklist size={35} className='text-gray-300' />
        </div>
        <p className="text-gray-300">Task</p>
      </button>
      <button onClick={() => handleNavClick('SPAI')}>
        <div className="glass rounded-xl py-3 flex items-center justify-center ">
          <Image src="/agent/agentlogo.png" alt="ORVN" width={35} height={35} className='scale-150'/>
        </div>
        <p className="text-gray-300">ORVN AI</p>
      </button>
      <button onClick={() => handleNavClick('invite')}>
      <div className="glass rounded-xl py-3 flex items-center justify-center ">
        <GoPersonAdd size={35} className='text-gray-300' />
        </div>
        <p className="text-gray-300">Invite</p>
      </button>
      <button
        onClick={() => {
          hapticFeedback('medium');
          startEarningTimer(6 * 60 * 60);
        }}
        disabled={earningTimer.isActive}
        className={cn(
          'text-white font-medium rounded-lg text-sm transition-opacity',
          earningTimer.isActive ? 'opacity-40' : 'opacity-100'
        )}
      >
        <div className="glass rounded-xl py-3 flex items-center justify-center ">
          <GoIssueReopened size={35}  className='text-gray-300' />
        </div>
        <p className="text-gray-300">Start</p>
      </button>
    </div>
  );
};

// Main Component
function TelegramMiniApp() {
  const [activeTab, setActiveTab] = useState('home');
  const [showLoader, setShowLoader] = useState(true);
  
  // Use the custom Telegram hook
  const { 
    user, 
    loading: telegramLoading, 
    error: telegramError, 
    webApp,
    showAlert,
    hapticFeedback,
    retry: retryTelegram,
    loadFallbackUser
  } = useTelegram();
  
  const { 
    agentTickets, 
    useAgentTicket, 
    setUser, 
    earningTimer, 
    startEarningTimer 
  } = useStore();
  
  const router = useRouter();

  // Show loader for 1.5 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowLoader(false);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  // Update store when user changes
  useEffect(() => {
    if (user) {
      console.log('✅ Setting user in store:', user);
      setUser(user);
    }
  }, [user, setUser]);

  const handleAgentAccess = useCallback(() => {
    if (agentTickets > 0) {
      useAgentTicket();
      setActiveTab('SPAI');
      hapticFeedback('success');
    } else {
      showAlert('You need at least 1 Agent Ticket to access the AI Agent.');
      hapticFeedback('error');
    }
  }, [agentTickets, useAgentTicket, showAlert, hapticFeedback]);

  const handleTabNavigation = useCallback((tab) => {
    console.log('Navigating to tab:', tab);
    setActiveTab(tab);
    hapticFeedback('light');
    router.push(`/?tab=${tab}`, { scroll: false });
  }, [router, hapticFeedback]);

  const TopNav = () => (
    <div>
      <div className="w-full flex justify-between items-center pb-3 px-1">
        <Image src="/logo.png" alt="Logo" width={200} height={100} priority />
        <div className="text-right">
          <p className="text-gray-200 text-sm">Welcome</p>
          <p className="text-white text-lg font-semibold">
            {user?.first_name || 'Loading...'}
          </p>
        </div>
      </div>
    </div>
  );

  const renderHomeContent = () => (
    <div className="space-y-6">
      <EarningTimer />
      <UserBalance />
      <SocialTask />
      <NavigationButtons
        setActiveTab={handleTabNavigation}
        earningTimer={earningTimer}
        startEarningTimer={startEarningTimer}
      />
      <div className="flex justify-between items-center">
        <h2 className="text-white text-2xl font-semibold">Explore Ideas</h2>
        {/* <button
          onClick={() => handleTabNavigation('dataCenter')}
          className="text-gray-300 text-sm hover:text-white transition-colors"
        >
          More
        </button> */}
      </div>
      <DataCenterHome />
      <div className="h-10" />
    </div>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        return renderHomeContent();
      case 'dataCenter':
        return <CoinAgent />;
      case 'SPAI':
        return <Agent />;
      case 'task':
        return <TaskCenter user={user} />;
      case 'invite':
        return <InviteCenter user={user} />;
      default:
        return renderHomeContent();
    }
  };

  // Show loader while initializing
  if (showLoader || telegramLoading) {
    return <CustomLoader />;
  }

  // Show error state with retry options
  if (telegramError && !user) {
    return (
      <div className="min-h-screen bg-[#021941] flex items-center justify-center p-4">
        <div className="text-center space-y-4 max-w-sm">
          <div className="text-red-400 mb-4">
            <h2 className="text-xl font-bold mb-2">Connection Issue</h2>
            <p className="text-sm">{telegramError}</p>
          </div>
          <div className="space-y-3">
            <button
              onClick={retryTelegram}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg block w-full transition-colors"
            >
              🔄 Retry Connection
            </button>
            <button
              onClick={loadFallbackUser}
              className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-3 rounded-lg block w-full transition-colors"
            >
              🧪 Continue with Test User
            </button>
            <button
              onClick={() => window.location.reload()}
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg block w-full transition-colors"
            >
              🔃 Reload Page
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Suspense fallback={<CustomLoader />}>
      <div className="min-h-screen max-w-md w-full orbitron mx-auto text-white flex flex-col items-center p-4 relative overflow-hidden">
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
          <div className="w-full">
            <TopNav />
            <SearchParamsWrapper setActiveTab={setActiveTab} renderContent={renderContent} />
          </div>
          
          {/* Bottom Navigation */}
        <div className="fixed bottom-0 left-0 right-0 flex justify-center z-50">
          <BottomNav
            activeTab={activeTab}
            setActiveTab={handleTabNavigation}
            handleAgentAccess={handleAgentAccess}
          />
        </div>
      </div>
    </Suspense>
  );
}

// Component to handle useSearchParams
const SearchParamsWrapper = ({ setActiveTab, renderContent }) => {
  const searchParams = useSearchParams();

  useEffect(() => {
    const tab = searchParams.get('tab') || 'home';
    setActiveTab(tab);
  }, [searchParams, setActiveTab]);

  return renderContent();
};

export default TelegramMiniApp;