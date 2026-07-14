import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

const ALL_BADGES_LIST = [
  {
    id: "daily_logger",
    name: "Daily Logger",
    description: "Log your daily carbon footprint for the first time.",
    icon: "📝"
  },
  {
    id: "green_commuter",
    name: "Green Commuter",
    description: "Log walking, cycling, or public transport with zero or ultra-low travel emissions.",
    icon: "🚲"
  },
  {
    id: "vegetarian_week",
    name: "Vegetarian Week",
    description: "Log vegetarian or vegan diets for 7 consecutive active days.",
    icon: "🥗"
  },
  {
    id: "low_carbon_champion",
    name: "Low Carbon Champion",
    description: "Keep daily emissions under your carbon budget for 7 consecutive days.",
    icon: "🏆"
  },
  {
    id: "streak_7",
    name: "7-Day Streak",
    description: "Log your activities for 7 consecutive calendar days.",
    icon: "🔥"
  },
  {
    id: "streak_30",
    name: "30-Day Streak",
    description: "Log your activities for 30 consecutive calendar days.",
    icon: "👑"
  }
];

export default function Profile() {
  const { user, refreshUserBudget } = useAuth();
  const [badgeData, setBadgeData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Budget editor state
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetVal, setBudgetVal] = useState("");
  const [budgetSubmitting, setBudgetSubmitting] = useState(false);
  const [budgetError, setBudgetError] = useState("");

  const fetchProfileData = async () => {
    try {
      const data = await api.getBadges();
      setBadgeData(data);
      if (user) {
        setBudgetVal(user.carbonBudget ? user.carbonBudget.toString() : "5.0");
      }
    } catch (err) {
      setError("Failed to fetch profile and badge metrics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileData();
  }, [user]);

  const handleUpdateBudget = async (e) => {
    e.preventDefault();
    setBudgetSubmitting(true);
    setBudgetError("");
    try {
      const parsedBudget = parseFloat(budgetVal);
      if (isNaN(parsedBudget) || parsedBudget <= 0) {
        throw new Error("Budget must be a positive number.");
      }
      const updated = await api.updateBudget(parsedBudget);
      refreshUserBudget(updated.carbonBudget);
      setEditingBudget(false);
    } catch (err) {
      setBudgetError(err.message || "Failed to update budget.");
    } finally {
      setBudgetSubmitting(false);
    }
  };

  const formatDate = (isoString) => {
    if (!isoString) return "";
    const d = new Date(isoString);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  if (loading) {
    return <div style={styles.loading}>Loading user profile...</div>;
  }

  const { badges = [], streakCount = 0, longestStreak = 0 } = badgeData || {};
  const earnedIds = badges.map((b) => b.id);
  const streak7Progress = Math.min((streakCount / 7) * 100, 100);
  const streak30Progress = Math.min((streakCount / 30) * 100, 100);

  return (
    <div style={styles.container} className="animate-fade-in">
      <h2 style={styles.header}>👤 User Profile & Sustainability Milestones</h2>
      <p style={styles.subHeader}>Manage your carbon budget, view logging streaks, and track unlocked badges.</p>

      {error && <div style={styles.errorBox}>{error}</div>}

      <div className="grid-2" style={{ marginBottom: "2rem" }}>
        {/* Profile Card & Budget Limit Settings */}
        <div className="card" style={styles.profileCard}>
          <div style={styles.avatarSection}>
            <div style={styles.avatar}>👤</div>
            <h3 style={styles.userName}>{user?.name}</h3>
            <p style={styles.userEmail}>{user?.email}</p>
          </div>

          <div style={styles.budgetSection}>
            <h4 style={styles.sectionSubTitle}>⚙️ Carbon Budget Settings</h4>
            <p style={styles.budgetLabel}>
              Your current daily carbon budget is <strong>{user?.carbonBudget?.toFixed(1)} kg CO₂e</strong>.
            </p>

            {editingBudget ? (
              <form onSubmit={handleUpdateBudget} style={styles.budgetForm}>
                <div style={styles.inputWrapper}>
                  <input
                    type="number"
                    min="0.5"
                    max="50"
                    step="0.1"
                    value={budgetVal}
                    onChange={(e) => setBudgetVal(e.target.value)}
                    style={styles.budgetInput}
                    required
                  />
                  <span style={styles.unitText}>kg CO₂e</span>
                </div>
                <div style={styles.btnGroup}>
                  <button type="submit" disabled={budgetSubmitting} className="btn btn-primary" style={styles.budgetBtn}>
                    {budgetSubmitting ? "Saving..." : "Save Limit"}
                  </button>
                  <button type="button" onClick={() => setEditingBudget(false)} className="btn btn-secondary" style={styles.budgetBtn}>
                    Cancel
                  </button>
                </div>
                {budgetError && <p style={styles.budgetErr}>{budgetError}</p>}
              </form>
            ) : (
              <button onClick={() => setEditingBudget(true)} className="btn btn-secondary" style={styles.editBudgetBtn}>
                ✏️ Customize Daily Carbon Budget
              </button>
            )}
          </div>
        </div>

        {/* Streaks & Progress Card */}
        <div className="card" style={styles.streaksCard}>
          <h3 style={styles.cardTitle}>🔥 Streak Tracking</h3>
          <div style={styles.streakGrid}>
            <div style={styles.streakMetric}>
              <span style={styles.streakEmoji}>🔥</span>
              <div>
                <h4 style={styles.streakNum}>{streakCount} Days</h4>
                <p style={styles.streakDesc}>Current logging streak</p>
              </div>
            </div>

            <div style={styles.streakMetric}>
              <span style={styles.streakEmoji}>👑</span>
              <div>
                <h4 style={styles.streakNum}>{longestStreak} Days</h4>
                <p style={styles.streakDesc}>Longest logging streak</p>
              </div>
            </div>
          </div>

          <div style={styles.challenges}>
            <div style={styles.progressContainer}>
              <div style={styles.progressLabel}>
                <span>7-Day Streak Challenge</span>
                <span>{streakCount}/7 Days</span>
              </div>
              <div style={styles.progressBarBg}>
                <div style={{ ...styles.progressBarFill, width: `${streak7Progress}%` }} />
              </div>
            </div>

            <div style={styles.progressContainer}>
              <div style={styles.progressLabel}>
                <span>30-Day Streak Challenge</span>
                <span>{streakCount}/30 Days</span>
              </div>
              <div style={styles.progressBarBg}>
                <div style={{ ...styles.progressBarFill, width: `${streak30Progress}%`, backgroundColor: "var(--accent)" }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Badges Showcase Card */}
      <div className="card">
        <h3 style={styles.gridTitle}>🎖️ Earned Badges Showcase</h3>
        <p style={styles.gridSubtitle}>Unlock badges by logging activities, maintaining streaks, and keeping under your carbon limit.</p>

        <div style={styles.badgesWrapper} className="badges-grid">
          {ALL_BADGES_LIST.map((b) => {
            const isEarned = earnedIds.includes(b.id);
            const earnedRecord = badges.find((rec) => rec.id === b.id);

            return (
              <div
                key={b.id}
                className={`badge-card ${isEarned ? "earned" : ""}`}
                style={styles.cardAlign}
              >
                <span style={styles.badgeIcon}>{b.icon}</span>
                <span style={styles.badgeName}>{b.name}</span>
                <span style={styles.badgeDesc}>{b.description}</span>
                {isEarned && (
                  <span style={styles.earnedDate}>
                    Earned: {formatDate(earnedRecord.earnedDate)}
                  </span>
                )}
              </div>
            );
          })}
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
  header: {
    color: "var(--primary)"
  },
  subHeader: {
    color: "var(--text-secondary)",
    fontSize: "0.95rem",
    marginTop: "-1rem",
    marginBottom: "1rem"
  },
  loading: {
    textAlign: "center",
    padding: "3rem",
    fontWeight: 600,
    color: "var(--text-secondary)"
  },
  errorBox: {
    padding: "1rem",
    background: "rgba(231, 76, 60, 0.12)",
    color: "var(--color-red)",
    border: "1px solid var(--color-red)",
    borderRadius: "var(--border-radius-sm)",
    fontSize: "0.9rem",
    fontWeight: 600,
    textAlign: "center"
  },
  profileCard: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "2rem",
    textAlign: "center"
  },
  avatarSection: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    marginBottom: "1.5rem"
  },
  avatar: {
    fontSize: "3rem",
    width: "80px",
    height: "80px",
    borderRadius: "50%",
    backgroundColor: "var(--border-color)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: "0.75rem"
  },
  userName: {
    fontSize: "1.4rem",
    fontWeight: 800,
    color: "var(--text-primary)"
  },
  userEmail: {
    fontSize: "0.9rem",
    color: "var(--text-secondary)"
  },
  budgetSection: {
    width: "100%",
    borderTop: "1px solid var(--border-color)",
    paddingTop: "1.25rem"
  },
  sectionSubTitle: {
    fontSize: "1rem",
    fontWeight: 700,
    color: "var(--primary)",
    marginBottom: "0.5rem"
  },
  budgetLabel: {
    fontSize: "0.9rem",
    color: "var(--text-secondary)",
    marginBottom: "1rem"
  },
  editBudgetBtn: {
    width: "100%",
    padding: "0.6rem",
    fontSize: "0.85rem"
  },
  budgetForm: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "0.75rem",
    width: "100%"
  },
  inputWrapper: {
    display: "flex",
    alignItems: "center",
    gap: "0.5rem"
  },
  budgetInput: {
    width: "80px",
    padding: "0.5rem",
    borderRadius: "var(--border-radius-sm)",
    border: "1px solid var(--border-color)",
    fontFamily: "var(--font-body)",
    fontSize: "0.95rem",
    textAlign: "center",
    backgroundColor: "var(--bg-surface-solid)",
    color: "var(--text-primary)"
  },
  unitText: {
    fontSize: "0.9rem",
    color: "var(--text-secondary)",
    fontWeight: 600
  },
  btnGroup: {
    display: "flex",
    gap: "0.5rem",
    width: "100%"
  },
  budgetBtn: {
    flex: 1,
    padding: "0.5rem",
    fontSize: "0.85rem"
  },
  budgetErr: {
    fontSize: "0.8rem",
    color: "var(--color-red)"
  },
  streaksCard: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    padding: "2rem"
  },
  cardTitle: {
    fontSize: "1.2rem",
    color: "var(--text-primary)",
    marginBottom: "1.25rem",
    fontWeight: 700
  },
  streakGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, 1fr)",
    gap: "1rem",
    marginBottom: "1.5rem"
  },
  streakMetric: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem"
  },
  streakEmoji: {
    fontSize: "2.25rem"
  },
  streakNum: {
    fontSize: "1.5rem",
    fontWeight: 800,
    color: "var(--text-primary)",
    lineHeight: 1.1
  },
  streakDesc: {
    fontSize: "0.75rem",
    color: "var(--text-secondary)",
    fontWeight: 500
  },
  challenges: {
    display: "flex",
    flexDirection: "column",
    gap: "1.25rem"
  },
  progressContainer: {
    width: "100%"
  },
  progressLabel: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: "0.8rem",
    fontWeight: 600,
    color: "var(--text-secondary)",
    marginBottom: "4px"
  },
  progressBarBg: {
    width: "100%",
    height: "8px",
    backgroundColor: "var(--border-color)",
    borderRadius: "4px",
    overflow: "hidden"
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "var(--secondary)",
    borderRadius: "4px",
    transition: "width 0.6s ease"
  },
  gridTitle: {
    fontSize: "1.2rem",
    fontWeight: 700,
    marginBottom: "0.25rem"
  },
  gridSubtitle: {
    fontSize: "0.85rem",
    color: "var(--text-secondary)",
    marginBottom: "1.5rem"
  },
  badgesWrapper: {
    marginTop: "0.5rem"
  },
  cardAlign: {
    justifyContent: "flex-start",
    minHeight: "170px"
  },
  badgeIcon: {
    fontSize: "2.25rem",
    marginBottom: "0.5rem"
  },
  badgeName: {
    fontWeight: 700,
    fontSize: "0.9rem",
    color: "var(--text-primary)",
    marginBottom: "0.25rem"
  },
  badgeDesc: {
    fontSize: "0.75rem",
    color: "var(--text-secondary)",
    lineHeight: 1.3,
    marginBottom: "0.5rem"
  },
  earnedDate: {
    fontSize: "0.7rem",
    color: "var(--primary)",
    fontWeight: 700,
    marginTop: "auto",
    background: "var(--primary-glow)",
    padding: "2px 6px",
    borderRadius: "4px"
  }
};
