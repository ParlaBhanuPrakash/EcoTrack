import React, { useState, useEffect } from "react";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import CarbonGauge from "./CarbonGauge";

export default function DashboardView({ reloadTrigger }) {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = async () => {
    try {
      const dbData = await api.getDashboard();
      setData(dbData);
    } catch (err) {
      setError("Failed to load dashboard metrics. Check if Flask backend is running.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchDashboard();
    }
  }, [user, reloadTrigger]);

  if (loading) {
    return <div style={styles.loading}>Loading EcoTrack dashboard...</div>;
  }

  if (error || !data) {
    return <div style={styles.error}>{error || "Error loading dashboard."}</div>;
  }

  const {
    todayEmissions,
    todayBreakdown,
    carbonBudget,
    budgetUsedPercentage,
    budgetStatus,
    weeklyAverage,
    monthlyTotal
  } = data;

  return (
    <div style={styles.container} className="animate-fade-in">
      <div style={styles.welcomeBanner}>
        <h1 style={styles.welcomeTitle}>Welcome back, {user.name}! 🌿</h1>
        <p style={styles.welcomeText}>Every action counts. Monitor your footprint to make a green difference today.</p>
      </div>

      <div className="grid-2">
        {/* Left Column: Gauge */}
        <div style={styles.leftCol}>
          <div className="card" style={{ textAlign: "center", display: "flex", flexDirection: "column", justifyContent: "center", height: "100%" }}>
            <h3 style={styles.cardTitle}>Today's Carbon Budget</h3>
            <CarbonGauge value={todayEmissions} budget={carbonBudget} />
          </div>
        </div>

        {/* Right Column: Summaries & Details */}
        <div style={styles.rightCol}>
          <div className="dashboard-summary-grid" style={styles.summaryGrid}>
            
            <div className="card" style={styles.summaryCard}>
              <span style={styles.cardEmoji}>🌱</span>
              <div>
                <h4 style={styles.summaryNum}>{todayEmissions.toFixed(2)} kg</h4>
                <p style={styles.summaryLabel}>Today's Emissions</p>
                <div style={styles.breakdownDetails}>
                  🚗 {todayBreakdown.travel.toFixed(1)} | 🍲 {todayBreakdown.food.toFixed(1)} | ⚡ {todayBreakdown.energy.toFixed(1)}
                </div>
              </div>
            </div>

            <div className="card" style={styles.summaryCard}>
              <span style={styles.cardEmoji}>📅</span>
              <div>
                <h4 style={styles.summaryNum}>{weeklyAverage.toFixed(2)} kg</h4>
                <p style={styles.summaryLabel}>Weekly Average</p>
                <p style={styles.summaryHelper}>Daily mean over last 7 days</p>
              </div>
            </div>

            <div className="card" style={styles.summaryCard}>
              <span style={styles.cardEmoji}>🌎</span>
              <div>
                <h4 style={styles.summaryNum}>{monthlyTotal.toFixed(1)} kg</h4>
                <p style={styles.summaryLabel}>Monthly Total</p>
                <p style={styles.summaryHelper}>Total logged this month</p>
              </div>
            </div>

            <div className="card" style={styles.summaryCard}>
              <span style={styles.cardEmoji}>🎯</span>
              <div>
                <h4 style={{
                  ...styles.summaryNum,
                  color: budgetStatus === "Green" ? "var(--color-green)" : (budgetStatus === "Yellow" ? "var(--color-yellow)" : "var(--color-red)")
                }}>{budgetStatus}</h4>
                <p style={styles.summaryLabel}>Carbon Budget Status</p>
                <p style={styles.summaryHelper}>{Math.round(budgetUsedPercentage)}% of budget used</p>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: "flex",
    flexDirection: "column",
    gap: "1.5rem"
  },
  welcomeBanner: {
    marginBottom: "1rem"
  },
  welcomeTitle: {
    fontSize: "1.75rem",
    fontWeight: 800,
    color: "var(--primary)"
  },
  welcomeText: {
    color: "var(--text-secondary)",
    fontSize: "0.95rem"
  },
  loading: {
    textAlign: "center",
    padding: "3rem",
    fontWeight: 600,
    color: "var(--text-secondary)"
  },
  error: {
    textAlign: "center",
    padding: "3rem",
    color: "var(--color-red)",
    fontWeight: 600
  },
  leftCol: {
    display: "flex",
    flexDirection: "column"
  },
  cardTitle: {
    fontSize: "1.1rem",
    color: "var(--text-primary)"
  },
  rightCol: {
    display: "flex",
    flexDirection: "column"
  },
  summaryGrid: {
    display: "grid",
    gridTemplateColumns: "1fr",
    gap: "1rem",
    height: "100%"
  },
  summaryCard: {
    display: "flex",
    alignItems: "center",
    gap: "1.25rem",
    padding: "1.25rem"
  },
  cardEmoji: {
    fontSize: "2.5rem"
  },
  summaryNum: {
    fontSize: "1.6rem",
    fontWeight: 800,
    lineHeight: 1.1,
    color: "var(--text-primary)"
  },
  summaryLabel: {
    fontSize: "0.85rem",
    color: "var(--text-secondary)",
    fontWeight: 500,
    marginTop: "2px"
  },
  summaryHelper: {
    fontSize: "0.75rem",
    color: "var(--text-muted)",
    marginTop: "2px"
  },
  breakdownDetails: {
    fontSize: "0.75rem",
    color: "var(--text-muted)",
    background: "var(--bg-primary)",
    padding: "2px 6px",
    borderRadius: "6px",
    marginTop: "4px",
    width: "fit-content"
  }
};

// Add styles to handle responsive grids inside summaryGrid dynamically
if (typeof window !== "undefined") {
  const styleTag = document.createElement("style");
  styleTag.innerHTML = `
    @media (min-width: 480px) {
      .dashboard-summary-grid {
        grid-template-columns: repeat(2, 1fr) !important;
      }
    }
  `;
  document.head.appendChild(styleTag);
}
styles.summaryGrid = { ...styles.summaryGrid, className: "dashboard-summary-grid" };
