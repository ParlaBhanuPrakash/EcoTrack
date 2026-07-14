import React, { useState } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Auth from "./components/Auth";
import DashboardView from "./components/DashboardView";
import HabitLogger from "./components/HabitLogger";
import SuggestionsList from "./components/SuggestionsList";
import Analytics from "./components/Analytics";
import ExportReport from "./components/ExportReport";
import Profile from "./components/Profile";

function AppContent() {
  const { user, loading } = useAuth();
  const [activePage, setActivePage] = useState("dashboard");
  
  // State trigger to force reload the dashboard when new activities are logged
  const [reloadTrigger, setReloadTrigger] = useState(0);

  const triggerReload = () => {
    setReloadTrigger(prev => prev + 1);
  };

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.spinner}>🌱</div>
        <p style={{ marginTop: "1rem", fontWeight: 600 }}>Loading EcoTrack...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div style={styles.authWrapper}>
        <Auth />
      </div>
    );
  }

  return (
    <div className="app-container">
      <Navbar activePage={activePage} setActivePage={setActivePage} />
      
      <main className="main-content">
        {activePage === "dashboard" && (
          <DashboardView reloadTrigger={reloadTrigger} />
        )}
        
        {activePage === "logger" && (
          <HabitLogger onLogSuccess={triggerReload} />
        )}

        {activePage === "suggestions" && (
          <SuggestionsList />
        )}
        
        {activePage === "analytics" && (
          <Analytics />
        )}
        
        {activePage === "reports" && (
          <ExportReport />
        )}

        {activePage === "profile" && (
          <Profile />
        )}
      </main>

      <footer style={styles.footer}>
        <p>© 2026 EcoTrack – Personal Carbon Footprint Tracker. Built for sustainability. 🌎</p>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

const styles = {
  loadingContainer: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "100vh",
    backgroundColor: "var(--bg-primary)",
    color: "var(--text-primary)"
  },
  spinner: {
    fontSize: "3rem",
    animation: "spin 2s linear infinite"
  },
  authWrapper: {
    backgroundColor: "var(--bg-primary)",
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center"
  },
  footer: {
    textAlign: "center",
    padding: "1.5rem",
    borderTop: "1px solid var(--border-color)",
    fontSize: "0.85rem",
    color: "var(--text-secondary)",
    backgroundColor: "var(--bg-surface-solid)",
    marginTop: "3rem"
  }
};

// Add standard keyframes dynamically for the loading screen spin
if (typeof window !== "undefined") {
  const styleTag = document.createElement("style");
  styleTag.innerHTML = `
    @keyframes spin {
      0% { transform: scale(1); }
      50% { transform: scale(1.2); }
      100% { transform: scale(1); }
    }
  `;
  document.head.appendChild(styleTag);
}
