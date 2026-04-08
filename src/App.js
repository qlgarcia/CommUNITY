import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { App as CapApp } from '@capacitor/app';
import ResidentApp from './ResidentApp';
import AdminApp from './admin/AdminApp';

/**
 * Handles the Android hardware back button.
 * Intercepts the back button event and navigates back in the router,
 * or exits the app if at the dashboard.
 */
function BackButtonHandler() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const listenerPromise = CapApp.addListener('backButton', () => {
      const path = location.pathname;
      // Path normalization: / and /dashboard are exit points
      if (path === '/' || path === '/dashboard') {
        CapApp.exitApp();
      } else {
        // Navigate back in history
        navigate(-1);
      }
    });

    return () => {
      // Correct async cleanup: wait for the listener promise to resolve before removing
      listenerPromise.then(handle => handle.remove());
    };
  }, [navigate, location.pathname]);

  return null;
}

function App() {
  return (
    <BrowserRouter>
      <BackButtonHandler />
      <Routes>
        <Route path="/admin/*" element={<AdminApp />} />
        <Route path="/*" element={<ResidentApp />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
