import React from 'react';
import logoCommUNITY from '../assets/logoCommUNITY.png';

import './SplashScreen.css';

const SplashScreen = ({ onAnimationComplete }) => {
  React.useEffect(() => {
    
    const timer = setTimeout(() => {
      if (onAnimationComplete) {
        onAnimationComplete();
      }
    }, 3000);

    return () => clearTimeout(timer);
  }, [onAnimationComplete]);

  return (
    <div className="splash-screen">
      
      <div className="splash-content">
        <div className="splash-icon-container">
          <img src={logoCommUNITY} className="splash-icon" alt="Logo" />
        </div>
        
        <h1 className="splash-title">
          <span className="splash-title-comm">Comm</span>
          <span className="splash-title-unity">UNITY</span>
        </h1>
        
        <p className="splash-tagline">One app. One Community</p>
      </div>
    </div>
  );
};

export default SplashScreen;

