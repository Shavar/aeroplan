import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { AppStateProvider } from "@/contexts";
import HomePage from "@/pages/HomePage";
import TermsPage from "@/pages/TermsPage";
import PrivacyPage from "@/pages/PrivacyPage";

const App: React.FC = () => {
  return (
    <Router>
      <AppStateProvider>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
        </Routes>
      </AppStateProvider>
    </Router>
  );
};

export default App;
