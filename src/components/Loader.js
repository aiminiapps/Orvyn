import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';

const CustomLoader = () => {
    const canvasRef = useRef(null);
    const imageRef = useRef(null);
    const animationFrameId = useRef(null); // Renamed for clarity
    const glitchIntervalId = useRef(null); // For glitch effect timing

    // Define the gradient colors
    const gradientColors = [
        '#9A80EB', '#FDB5FF', '#FFEC9DD', '#FFCECB', '#FDB5FF'
    ];

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        const img = imageRef.current;

        if (!canvas || !ctx || !img) return;

        // Set canvas size
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;

        const drawImageGlitch = () => {
            // Clear canvas
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Draw the original image
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

            // Apply glitch effect
            // A simple glitch: randomly offset parts of the image
            const glitchAmount = 2; // Max pixel offset for glitch
            const numSlices = 10; // How many horizontal slices to glitch
            for (let i = 0; i < numSlices; i++) {
                const sliceHeight = canvas.height / numSlices;
                const sy = i * sliceHeight; // Source Y
                const sh = sliceHeight;    // Source Height

                const dx = Math.random() * glitchAmount * 2 - glitchAmount; // Destination X offset
                const dy = Math.random() * glitchAmount * 2 - glitchAmount; // Destination Y offset

                const dw = canvas.width;   // Destination Width
                const dh = sliceHeight;    // Destination Height

                ctx.drawImage(
                    canvas, // Draw from current canvas content to create offset effect
                    0, sy, dw, sh, // Source rect
                    dx, sy + dy, dw, dh // Destination rect (with offsets)
                );
            }
        };

        const startGlitch = () => {
            // Clear any existing intervals
            if (glitchIntervalId.current) {
                clearInterval(glitchIntervalId.current);
            }

            // Start glitching, then stop briefly, then restart
            const glitchCycle = () => {
                let glitchDuration = 50 + Math.random() * 150; // Glitch for 50-200ms
                let pauseDuration = 500 + Math.random() * 2000; // Pause for 0.5-2.5s

                let glitchFrames = Math.ceil(glitchDuration / (1000 / 60)); // frames per second / glitch duration
                let currentGlitchFrame = 0;

                const glitchAnimation = () => {
                    if (currentGlitchFrame < glitchFrames) {
                        drawImageGlitch();
                        currentGlitchFrame++;
                        animationFrameId.current = requestAnimationFrame(glitchAnimation);
                    } else {
                        // Stop glitching, draw original image
                        ctx.clearRect(0, 0, canvas.width, canvas.height);
                        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                        setTimeout(glitchCycle, pauseDuration); // Pause then restart cycle
                    }
                };
                animationFrameId.current = requestAnimationFrame(glitchAnimation);
            };

            glitchCycle(); // Start the first glitch cycle
        };


        // Start animation when image loads
        const handleImageLoad = () => {
            startGlitch(); // Start the glitch effect
        };

        if (img.complete) {
            handleImageLoad();
        } else {
            img.addEventListener('load', handleImageLoad);
        }

        return () => {
            if (animationFrameId.current) {
                cancelAnimationFrame(animationFrameId.current);
            }
            if (glitchIntervalId.current) {
                clearInterval(glitchIntervalId.current);
            }
            img.removeEventListener('load', handleImageLoad);
        };
    }, []);

    return (
        <div
            className='min-h-screen max-w-md w-full relative flex items-center justify-center mx-auto overflow-hidden'
            // style={{
            //     // Background gradient with noise
            //     background: `
            //         linear-gradient(135deg, ${gradientColors.join(', ')}),
            //         url(/background.svg)
            //     `,
            //     backgroundSize: 'cover, auto',
            //     backgroundBlendMode: 'overlay', // Blend noise over gradient
            // }}
        >
          <div className="fixed top-0 inset-0 opacity-90 -z-10">
            <Image
              src="/loaderbgsvg.svg"
              alt="Background"
              layout="fill"
              objectFit="cover"
              priority
              className='opacity-100'
            />
        </div>
            {/* Logo with glitch effect - positioned above background */}
            <div className="relative z-10">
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
                        crossOrigin="anonymous"
                        priority={true}
                    />

                    {/* Canvas for glitch effect */}
                    <canvas
                        ref={canvasRef}
                        className="relative z-10 rounded-lg"
                        style={{
                            width: `${imageRef.current?.naturalWidth || 270}px`,
                            height: `${imageRef.current?.naturalHeight || 80}px`,
                            imageRendering: 'pixelated', // Helps with sharper glitch lines
                        }}
                    />
                </motion.div>
            </div>
        </div>
    );
};

export default CustomLoader;