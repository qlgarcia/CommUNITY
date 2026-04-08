import React from 'react';

const HandshakeIcon = ({ className, size = 80 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      
      <path
        d="M25 45 L25 60 L15 60 L15 50 Q15 40 20 40 L25 45 Z"
        stroke="black"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      
      <path
        d="M25 45 L30 40 L30 25 Q30 20 35 20 L40 25"
        stroke="black"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      
      <path
        d="M30 40 L25 45 L25 50 L30 45"
        stroke="black"
        strokeWidth="2"
        fill="none"
      />
      
      <path
        d="M15 50 L12 52 M15 55 L12 57 M15 58 L12 60"
        stroke="black"
        strokeWidth="2"
        strokeLinecap="round"
      />
      
      
      <path
        d="M75 45 L75 60 L85 60 L85 50 Q85 40 80 40 L75 45 Z"
        stroke="black"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      
      <path
        d="M75 45 L70 40 L70 25 Q70 20 65 20 L60 25"
        stroke="black"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      
      <path
        d="M70 40 L75 45 L75 50 L70 45"
        stroke="black"
        strokeWidth="2"
        fill="none"
      />
      
      <path
        d="M85 50 L88 52 M85 55 L88 57 M85 58 L88 60"
        stroke="black"
        strokeWidth="2"
        strokeLinecap="round"
      />
      
      
      <path
        d="M35 45 Q40 50 50 50 Q60 50 65 45"
        stroke="black"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M35 50 Q40 55 50 55 Q60 55 65 50"
        stroke="black"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export default HandshakeIcon;

