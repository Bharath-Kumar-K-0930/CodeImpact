import React from 'react';

export const Logo = ({ className, size = 32 }: { className?: string, size?: number }) => {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={className}
        >
            {/* Hexagon Frame */}
            <path
                d="M50 5 L93.3 30 V80 L50 105 L6.7 80 V30 Z"
                stroke="currentColor"
                strokeWidth="8"
                strokeLinejoin="round"
                className="opacity-100"
            />
            {/* Inner Nodes */}
            <circle cx="50" cy="55" r="12" fill="currentColor" className="text-brand-lime" />
            <circle cx="30" cy="35" r="6" fill="currentColor" className="opacity-60" />
            <circle cx="70" cy="35" r="6" fill="currentColor" className="opacity-60" />
            <circle cx="50" cy="85" r="6" fill="currentColor" className="opacity-60" />

            {/* Connections */}
            <line x1="30" y1="35" x2="50" y2="55" stroke="currentColor" strokeWidth="4" className="opacity-40" />
            <line x1="70" y1="35" x2="50" y2="55" stroke="currentColor" strokeWidth="4" className="opacity-40" />
            <line x1="50" y1="85" x2="50" y2="67" stroke="currentColor" strokeWidth="4" className="opacity-40" />
        </svg>
    );
};
