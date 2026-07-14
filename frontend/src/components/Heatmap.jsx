import React from "react";

export default function Heatmap({ data = {}, budget = 5.0 }) {
  // Generate the last 60 calendar days (same sequence as backend)
  const daysCount = 60;
  const today = new Date();
  
  const dates = [];
  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    dates.push(d.toISOString().split("T")[0]);
  }

  const getIntensityColor = (val) => {
    if (!val || val <= 0) return "var(--border-color)"; // Default light grey
    
    // Determine color based on budget thresholds
    const ratio = val / budget;
    if (ratio < 0.6) return "rgba(46, 204, 113, 0.3)";  // Light green
    if (ratio < 0.9) return "rgba(46, 204, 113, 0.7)";  // Bold green
    if (ratio <= 1.0) return "rgba(241, 196, 15, 0.8)"; // Yellow (near limit)
    return "rgba(231, 76, 60, 0.9)";                  // Red (exceeded)
  };

  const formatDateLabel = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  return (
    <div style={styles.container}>
      <h3 style={styles.title}>📅 60-Day Emission Intensity Heatmap</h3>
      <p style={styles.subtitle}>Hover over blocks to see daily emission summaries.</p>
      
      <div style={styles.gridWrapper}>
        <div style={styles.grid}>
          {dates.map((date) => {
            const val = data[date] || 0;
            const color = getIntensityColor(val);
            const tooltipText = `${formatDateLabel(date)}: ${val > 0 ? val.toFixed(2) + " kg CO₂e" : "No logs"}`;
            
            return (
              <div
                key={date}
                className="heatmap-day"
                style={{ backgroundColor: color }}
                data-tooltip={tooltipText}
              />
            );
          })}
        </div>
      </div>
      
      <div style={styles.legend}>
        <span style={styles.legendLabel}>Lower</span>
        <div style={{ ...styles.legendBox, backgroundColor: "var(--border-color)" }} />
        <div style={{ ...styles.legendBox, backgroundColor: "rgba(46, 204, 113, 0.3)" }} />
        <div style={{ ...styles.legendBox, backgroundColor: "rgba(46, 204, 113, 0.7)" }} />
        <div style={{ ...styles.legendBox, backgroundColor: "rgba(241, 196, 15, 0.8)" }} />
        <div style={{ ...styles.legendBox, backgroundColor: "rgba(231, 76, 60, 0.9)" }} />
        <span style={styles.legendLabel}>Higher</span>
      </div>
    </div>
  );
}

const styles = {
  container: {
    padding: "0.5rem 0",
    display: "flex",
    flexDirection: "column"
  },
  title: {
    fontSize: "1.1rem",
    marginBottom: "0.25rem"
  },
  subtitle: {
    color: "var(--text-secondary)",
    fontSize: "0.85rem",
    marginBottom: "1rem"
  },
  gridWrapper: {
    overflowX: "auto",
    paddingBottom: "8px"
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(15, 18px)", // 15 columns of 4 rows = 60 days
    gridTemplateRows: "repeat(4, 18px)",
    gridAutoFlow: "column",
    gap: "6px",
    width: "max-content",
    margin: "0 auto"
  },
  legend: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "4px",
    marginTop: "1rem",
    fontSize: "0.75rem"
  },
  legendLabel: {
    color: "var(--text-secondary)",
    margin: "0 4px"
  },
  legendBox: {
    width: "14px",
    height: "14px",
    borderRadius: "3px"
  }
};
