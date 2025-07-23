'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import Image from 'next/image';

// Import new, more rounded and visually appealing React Icons
import { 
    IoPersonAddOutline,   // Person Add for Invite
    IoCheckmarkDoneOutline // Checkmark/Done for Task
} from 'react-icons/io5'; 
import { FiHome } from "react-icons/fi";
import { IoLogoAppleAr } from "react-icons/io5";


export default function BottomNav({ activeTab, setActiveTab }) {
    const [isVisible, setIsVisible] = useState(true);

    const navItems = [
        { 
            id: 'home', 
            icon: FiHome, // New Icon
            label: 'Agent' // Label kept in data for accessibility if needed, but not rendered
        },
        { 
            id: 'dataCenter', 
            icon:IoLogoAppleAr, // New Icon
            label: 'Data center' 
        },
        { 
            id: 'SPAI', 
            icon: '/agent/agentlogo.png', // Special icon remains
            label: 'SPAI',
            isSpecial: true
        },
        { 
            id: 'invite', 
            icon: IoPersonAddOutline, // New Icon
            label: 'Invite' 
        },
        { 
            id: 'task', 
            icon: IoCheckmarkDoneOutline, // New Icon
            label: 'Task' 
        },
    ];

    return (
        <div className="glass-light w-full bottomnav backdrop-blur-sm rounded-t-xl py-1 shadow-xl">
            <nav className={cn(
                "flex justify-around items-center w-full transition-all duration-300 transform",
                isVisible ? "translate-y-0 opacity-100" : "translate-y-20 opacity-0"
            )}>
                {navItems.map((item) => (
                    <Link
                        key={item.id}
                        href={`/?tab=${item.id}`}
                        onClick={() => setActiveTab(item.id)}
                        className={cn(
                            "flex flex-col items-center px-2.5 py-2 relative transition-all duration-300 rounded-lg",
                            activeTab === item.id
                                ? "text-white"
                                : "text-gray-400 hover:text-white"
                        )}
                    >
                        <div className={cn(
                            "transition-all duration-300 flex items-center justify-center",
                            activeTab === item.id && !item.isSpecial
                                ? "text-white"
                                : "",
                            // Removed 'mb-1' for non-special icons to compensate for label removal
                        )}>
                            {item.isSpecial ? (
                                <Image 
                                    src={item.icon} 
                                    width={50} 
                                    height={50} 
                                    quality={80} 
                                    alt={item.label} 
                                    className={cn(
                                        activeTab === item.id 
                                            ? "scale-[105%]"
                                            : "scale-[100%]",
                                        "mt-1" // Keep the margin top for special icon
                                    )}
                                />
                            ) : (
                                <item.icon 
                                    size={28} // Slightly larger size for better visibility without text
                                    className={cn(
                                        "transition-colors duration-300",
                                        activeTab === item.id ? "text-black" : "text-gray-600 group-hover:text-white"
                                    )}
                                />
                            )}
                        </div>
                        {/* Label text removed as requested */}
                        {/* <span className={cn(
                            "text-[10px] font-medium transition-all duration-300",
                            activeTab === item.id
                                ? "opacity-100 text-white"
                                : "opacity-70 text-gray-400",
                            item.isSpecial ? "mt-1" : ""
                        )}>
                            {item.label}
                        </span> */}
                        {activeTab === item.id && (
                            <div className="absolute hidden -bottom-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-green-400 rounded-full" />
                        )}
                    </Link>
                ))}
            </nav>
        </div>
    );
}