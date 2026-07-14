import React from "react";

export default function CarbonGauge({ value = 0, budget = 5.0 }) {
  const safeValue = Math.max(0, parseFloat(value));
  const safeBudget = Math.max(0.1, parseFloat(budget));
  
  // Calculate percentage
  const pct = (safeValue / safeBudget) * 100;
  const displayPct = Math.round(pct);
  
  // SVG circular properties
  const radius = 60;
  const strokeWidth = 10;
  const circumference = 2 * Math.PI * radius;
  
  // Cap dash offset calculations to 100% physically, but display actual text
  const fillPct = Math.min(100, pct);
  const strokeDashoffset = circumference - (fillPct / 100) * circumference;

  // Determine status color
  let statusColor = "var(--color-green)";
  let statusBg = "rgba(46, 204, 113, 0.1)";
  
  if (pct >= 80 && pct <= 100) {
    statusColor = "var(--color-yellow)";
    statusBg = "rgba(241, 196, 15, 0.1)";
  } else if (pct > 100) {
    statusColor = "var(--color-red)";
    statusBg = "rgba(231, 76, 60, 0.1)";
  }

  return (
    <div style={styles.gaugeContainer}>
      <div style={styles.svgWrapper}>
        <svg width="160" height="160" viewBox="0 0 160 160">
          {/* Background circle */}
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="transparent"
            stroke="var(--border-color)"
            strokeWidth={strokeWidth}
          />
          {/* Foreground animated progress circle */}
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="transparent"
            stroke={statusColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            style={styles.progressCircle}
            transform="rotate(-90 80 80)"
          />
        </svg>

        {/* Text inside the gauge */}
        <div style={styles.gaugeText}>
          <span style={{ ...styles.percentageNum, color: statusColor }}>
            {displayPct}%
          </span>
          <span style={styles.subtext}>of budget</span>
        </div>
      </div>

      <div style={styles.details}>
        <div style={styles.statLine}>
          <span style={styles.statLabel}>Logged:</span>
          <span style={styles.statValue}>{safeValue.toFixed(2)} kg CO₂e</span>
        </div>
        <div style={styles.statLine}>
          <span style={styles.statLabel}>Daily Budget:</span>
          <span style={styles.statValue}>{safeBudget.toFixed(1)} kg CO₂e</span>
        </div>
        <div style={{
          ...styles.statusBadge,
          color: statusColor,
          backgroundColor: statusBg
        }}>
          {pct <= 100 ? (pct >= 80 ? "⚠️ Near Limit" : "✓ Under Budget") : "❌ Budget Exceeded"}
        </div>
      </div>
    </div>
  );
}

const styles = {
  gaugeContainer: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: "1rem",
    gap: "1.5rem"
  },
  svgWrapper: {
    position: "relative",
    width: "160px",
    height: "160px"
  },
  progressCircle: {
    transition: "stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1), stroke 0.3s ease"
  },
  gaugeText: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center"
  },
  percentageNum: {
    fontFamily: "var(--font-heading)",
    fontSize: "2rem",
    fontWeight: 800,
    lineHeight: 1
  },
  subtext: {
    fontSize: "0.75rem",
    color: "var(--text-secondary)",
    fontWeight: 500,
    textTransform: "uppercase",
    marginTop: "2px"
  },
  details: {
    width: "100%",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "0.5rem"
  },
  statLine: {
    display: "flex",
    justifyContent: "space-between",
    width: "100%",
    maxWidth: "200px",
    fontSize: "0.9rem"
  },
  statLabel: {
    color: "var(--text-secondary)"
  },
  statValue: {
    fontWeight: 600
  },
  statusBadge: {
    marginTop: "0.5rem",
    padding: "0.35rem 0.75rem",
    borderRadius: "12px",
    fontSize: "0.8rem",
    fontWeight: 700,
    textAlign: "center"
  }
};
