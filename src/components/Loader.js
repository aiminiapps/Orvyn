import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';

const CustomLoader = () => {
  const canvasRef = useRef(null);
  const imageRef = useRef(null);
  const animationRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const img = imageRef.current;
    
    if (!canvas || !ctx || !img) return;

    // Set canvas size
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;

    let shinePosition = -50;
    const shineWidth = 40;
    const totalWidth = canvas.width + shineWidth + 50;

    const animate = () => {
      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Draw the original image
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      
      // Create shine effect
      const gradient = ctx.createLinearGradient(
        shinePosition - shineWidth/2, 0, 
        shinePosition + shineWidth/2, 0
      );
      
      gradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
      gradient.addColorStop(0.3, 'rgba(255, 255, 255, 0.3)');
      gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.6)');
      gradient.addColorStop(0.7, 'rgba(255, 255, 255, 0.3)');
      gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
      
      // Apply shine with composite operation
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = gradient;
      ctx.fillRect(shinePosition - shineWidth/2, 0, shineWidth, canvas.height);
      ctx.globalCompositeOperation = 'source-over';
      
      // Update shine position
      shinePosition += 2;
      if (shinePosition > totalWidth) {
        shinePosition = -50;
        // Add delay before next shine
        setTimeout(() => {
          animationRef.current = requestAnimationFrame(animate);
        }, 2000);
      } else {
        animationRef.current = requestAnimationFrame(animate);
      }
    };

    // Start animation when image loads
    const handleImageLoad = () => {
      animate();
    };

    if (img.complete) {
      handleImageLoad();
    } else {
      img.addEventListener('load', handleImageLoad);
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      img.removeEventListener('load', handleImageLoad);
    };
  }, []);

  return (
    <div className='min-h-screen bg-[#041834] max-w-md w-full relative flex items-center justify-center mx-auto overflow-hidden'>
      {/* SVG Mesh Background */}
      <svg className="absolute inset-0 w-full h-full z-0" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="0.8"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
        {/* Blue Beam Effect on SVG */}
        <motion.rect
          x="0" y="0" width="80" height="100%"
          fill="url(#blueBeamGradient)"
          initial={{ x: -80 }}
          animate={{ x: `calc(100% + 80px)` }} // Move across the whole screen and off
          transition={{ duration: 2.5, repeat: Infinity, ease: "linear" }}
        />
      </svg>

      {/* Logo with advanced canvas shine effect - positioned above SVG */}
      <div className="relative z-10"> {/* Ensure logo is above the SVG background */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="relative"
        >
          {/* Hidden image for canvas reference */}
          <Image 
            ref={imageRef}
            src='/logo.png' 
            alt='logo' 
            width={270} 
            height={80}
            quality={100}
            className="opacity-0 absolute"
            crossOrigin="anonymous" // Important for canvas if image is from different origin
            priority={true} // Prioritize loading for initial render
          />
          
          {/* Canvas for shine effect */}
          <canvas 
            ref={canvasRef}
            className="relative z-10 rounded-lg"
            style={{ width: `${imageRef.current?.naturalWidth || 270}px`, height: `${imageRef.current?.naturalHeight || 80}px` }}
          />
        </motion.div>
      </div>
    </div>
  );
};

export default CustomLoader;