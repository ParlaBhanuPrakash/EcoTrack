import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";

export default function Navbar({ activePage, setActivePage }) {
  const { user, logout } = useAuth();
  const [theme, setTheme] = useState(localStorage.getItem("ecotrack_theme") || "light");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("ecotrack_theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === "light" ? "dark" : "light"));
  };

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: "📊" },
    { id: "logger", label: "Log Habits", icon: "📝" },
    { id: "suggestions", label: "AI Suggestions", icon: "🤖" },
    { id: "analytics", label: "Analytics", icon: "📈" },
    { id: "reports", label: "Reports & Offsets", icon: "📄" },
    { id: "profile", label: "My Profile", icon: "👤" }
  ];

  return (
    <nav style={styles.nav}>
      <div style={styles.container}>
        <div style={styles.brand} onClick={() => setActivePage("dashboard")}>
          <span style={styles.logoIcon}>🌱</span>
          <span style={styles.logoText}>EcoTrack</span>
        </div>

        {/* Desktop Nav Items */}
        <div className="desktop-menu-display" style={styles.desktopMenu}>
          {user && navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              style={{
                ...styles.navBtn,
                ...(activePage === item.id ? styles.navBtnActive : {})
              }}
            >
              <span style={{ marginRight: "4px" }}>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>

        <div style={styles.rightActions}>
          {user && (
            <div style={styles.streakIndicator} title="Current logging streak">
              🔥 <span style={styles.streakCount}>{user.streakCount || 0}</span>
            </div>
          )}
          
          <button onClick={toggleTheme} style={styles.themeToggle} title="Toggle Dark/Light Mode">
            {theme === "light" ? "🌙" : "☀️"}
          </button>

          {user ? (
            <div className="user-section-display" style={styles.userSection}>
              <span style={styles.userName}>{user.name}</span>
              <button onClick={logout} style={styles.logoutBtn}>
                Logout
              </button>
            </div>
          ) : null}

          {user && (
            <button 
              className="mobile-toggle-hide"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)} 
              style={styles.mobileMenuToggle}
            >
              ☰
            </button>
          )}
        </div>
      </div>

      {/* Mobile Menu Panel */}
      {user && mobileMenuOpen && (
        <div style={styles.mobileMenu}>
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActivePage(item.id);
                setMobileMenuOpen(false);
              }}
              style={{
                ...styles.mobileNavBtn,
                ...(activePage === item.id ? styles.mobileNavBtnActive : {})
              }}
            >
              <span style={{ marginRight: "8px" }}>{item.icon}</span>
              {item.label}
            </button>
          ))}
          <div style={styles.mobileUserSection}>
            <span style={{ fontWeight: 600 }}>{user.name}</span>
            <button onClick={() => { logout(); setMobileMenuOpen(false); }} style={styles.mobileLogoutBtn}>
              Logout
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}

const styles = {
  nav: {
    background: "var(--bg-surface-solid)",
    borderBottom: "1px solid var(--border-color)",
    padding: "1rem 1.5rem",
    position: "sticky",
    top: 0,
    zIndex: 100,
    backdropFilter: "blur(var(--glass-blur))",
    transition: "var(--transition)"
  },
  container: {
    maxWidth: "1200px",
    margin: "0 auto",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center"
  },
  brand: {
    display: "flex",
    alignItems: "center",
    gap: "0.5rem",
    cursor: "pointer"
  },
  logoIcon: {
    fontSize: "1.75rem"
  },
  logoText: {
    fontFamily: "var(--font-heading)",
    fontSize: "1.4rem",
    fontWeight: 800,
    color: "var(--primary)"
  },
  desktopMenu: {
    display: "none",
    gap: "0.25rem"
  },
  rightActions: {
    display: "flex",
    alignItems: "center",
    gap: "1rem"
  },
  navBtn: {
    background: "none",
    border: "none",
    padding: "0.5rem 0.75rem",
    borderRadius: "var(--border-radius-sm)",
    fontFamily: "var(--font-heading)",
    fontWeight: 600,
    fontSize: "0.9rem",
    color: "var(--text-secondary)",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    transition: "var(--transition)",
    whiteSpace: "nowrap"
  },
  navBtnActive: {
    color: "var(--primary)",
    background: "var(--border-color)"
  },
  streakIndicator: {
    fontSize: "1.1rem",
    display: "flex",
    alignItems: "center",
    fontWeight: 700,
    color: "#e67e22",
    background: "rgba(230, 126, 34, 0.1)",
    padding: "0.25rem 0.6rem",
    borderRadius: "20px"
  },
  streakCount: {
    marginLeft: "2px"
  },
  themeToggle: {
    background: "var(--border-color)",
    border: "none",
    cursor: "pointer",
    fontSize: "1.25rem",
    width: "38px",
    height: "38px",
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "var(--transition)"
  },
  userSection: {
    display: "none",
    alignItems: "center",
    gap: "0.75rem"
  },
  userName: {
    fontWeight: 600,
    fontSize: "0.95rem"
  },
  logoutBtn: {
    background: "none",
    border: "1px solid var(--border-color)",
    padding: "0.35rem 0.75rem",
    borderRadius: "var(--border-radius-sm)",
    fontFamily: "var(--font-heading)",
    fontWeight: 500,
    fontSize: "0.85rem",
    cursor: "pointer",
    color: "var(--text-secondary)",
    transition: "var(--transition)"
  },
  mobileMenuToggle: {
    background: "none",
    border: "none",
    fontSize: "1.5rem",
    cursor: "pointer",
    color: "var(--text-primary)"
  },
  mobileMenu: {
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
    padding: "1rem 0",
    borderTop: "1px solid var(--border-color)",
    marginTop: "0.75rem"
  },
  mobileNavBtn: {
    background: "none",
    border: "none",
    padding: "0.75rem 1rem",
    textAlign: "left",
    fontSize: "1rem",
    fontFamily: "var(--font-heading)",
    fontWeight: 600,
    color: "var(--text-secondary)",
    width: "100%",
    borderRadius: "var(--border-radius-sm)",
    cursor: "pointer"
  },
  mobileNavBtnActive: {
    color: "var(--primary)",
    background: "var(--border-color)"
  },
  mobileUserSection: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "0.75rem 1rem",
    borderTop: "1px solid var(--border-color)",
    marginTop: "0.5rem"
  },
  mobileLogoutBtn: {
    background: "none",
    border: "1px solid #e74c3c",
    color: "#e74c3c",
    padding: "0.35rem 0.75rem",
    borderRadius: "var(--border-radius-sm)",
    cursor: "pointer"
  }
};

// Add responsive media query rules using standard CSS in head dynamically
if (typeof window !== "undefined") {
  const styleTag = document.createElement("style");
  styleTag.innerHTML = `
    @media (min-width: 992px) {
      .desktop-menu-display { display: flex !important; }
      .mobile-toggle-hide { display: none !important; }
      .user-section-display { display: flex !important; }
    }
  `;
  document.head.appendChild(styleTag);
}
