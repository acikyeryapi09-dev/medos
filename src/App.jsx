import React from 'react';
import { ErrorBoundary } from "./components/ErrorBoundary";
import SummaryApp from "./assets/SummaryCards";

// App.jsx - Ana entry point
// SummaryCards.jsx'deki AppContent'i ErrorBoundary wrapper'ı ile export et
export default function App() {
  return <SummaryApp />;
}
