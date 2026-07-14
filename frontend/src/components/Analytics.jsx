import React, { useState, useEffect } from "react";
import { Line, Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from "chart.js";
import { api } from "../services/api";
import Heatmap from "./Heatmap";

// Register ChartJS modules
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function Analytics() {
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const data = await api.getHistory();
        setAnalyticsData(data);
      } catch (err) {
        setError("Failed to fetch historical analytics data.");
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return <div style={styles.loading}>Loading charts and analytics...</div>;
  }

  if (error || !analyticsData) {
    return <div style={styles.error}>{error || "No data available."}</div>;
  }

  const { lineChartData, barChartData, heatmapData, metrics } = analyticsData;

  // Format dates for chart labels
  const formatDateLabel = (dateStr) => {
    if (!dateStr) return "";
    const parts = dateStr.split("-"); // YYYY-MM-DD
    if (parts.length === 3) {
      // Return MM/DD format
      return `${parts[1]}/${parts[2]}`;
    }
    return dateStr;
  };

  // 1. Line Chart Config (30 Days Total Emissions vs Budget)
  const lineLabels = lineChartData.map((d) => formatDateLabel(d.date));
  const lineTotals = lineChartData.map((d) => d.total);
  // Get budget value from user storage or default to 5.0
  const user = api.getCurrentUser() || {};
  const currentBudget = user.carbonBudget || 5.0;
  const budgetLine = lineChartData.map(() => currentBudget);

  const lineData = {
    labels: lineLabels,
    datasets: [
      {
        label: "Your Daily Emissions (kg CO₂e)",
        data: lineTotals,
        fill: true,
        borderColor: "rgba(46, 204, 113, 1)",
        backgroundColor: "rgba(46, 204, 113, 0.15)",
        tension: 0.3,
        pointBackgroundColor: "rgba(46, 204, 113, 1)",
        pointHoverRadius: 6,
        borderWidth: 3
      },
      {
        label: "Daily Carbon Budget Limit",
        data: budgetLine,
        fill: false,
        borderColor: "rgba(231, 76, 60, 0.8)",
        borderDash: [5, 5],
        borderWidth: 2,
        pointStyle: "none",
        pointRadius: 0
      }
    ]
  };

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top",
        labels: {
          color: "var(--text-primary)",
          font: { family: "Inter", weight: 500 }
        }
      },
      tooltip: {
        backgroundColor: "var(--bg-surface-solid)",
        titleColor: "var(--text-primary)",
        bodyColor: "var(--text-secondary)",
        borderColor: "var(--border-color)",
        borderWidth: 1
      }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: "var(--text-muted)" }
      },
      y: {
        grid: { color: "var(--border-color)" },
        ticks: { color: "var(--text-muted)" }
      }
    }
  };

  // 2. Bar Chart Config (14 Days Stacked Breakdown)
  const barLabels = barChartData.map((d) => formatDateLabel(d.date));
  const barTravel = barChartData.map((d) => d.travel);
  const barFood = barChartData.map((d) => d.food);
  const barEnergy = barChartData.map((d) => d.energy);

  const barData = {
    labels: barLabels,
    datasets: [
      {
        label: "Travel",
        data: barTravel,
        backgroundColor: "rgba(52, 152, 219, 0.8)", // Ocean Blue
        borderRadius: 4
      },
      {
        label: "Food",
        data: barFood,
        backgroundColor: "rgba(46, 204, 113, 0.8)",  // Mint Green
        borderRadius: 4
      },
      {
        label: "Energy",
        data: barEnergy,
        backgroundColor: "rgba(241, 196, 15, 0.8)", // Yellow
        borderRadius: 4
      }
    ]
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top",
        labels: {
          color: "var(--text-primary)",
          font: { family: "Inter", weight: 500 }
        }
      }
    },
    scales: {
      x: {
        stacked: true,
        grid: { display: false },
        ticks: { color: "var(--text-muted)" }
      },
      y: {
        stacked: true,
        grid: { color: "var(--border-color)" },
        ticks: { color: "var(--text-muted)" }
      }
    }
  };

  return (
    <div style={styles.container} className="animate-fade-in">
      <h2 style={styles.header}>📈 Carbon Analytics Dashboard</h2>
      <p style={styles.subHeader}>Track long-term emission trends, budget compliance, and category distributions.</p>

      {/* Metrics Summary Grid */}
      <div className="grid-4" style={styles.metricsGrid}>
        <div className="card" style={styles.metricCard}>
          <span style={styles.cardEmoji}>📉</span>
          <div style={styles.metricText}>
            <span style={styles.metricValue}>
              {metrics.bestDay.value > 0 ? `${metrics.bestDay.value.toFixed(1)} kg` : "N/A"}
            </span>
            <span style={styles.metricLabel}>Best Day (Lowest)</span>
            {metrics.bestDay.date && (
              <span style={styles.metricDate}>{formatDateLabel(metrics.bestDay.date)}</span>
            )}
          </div>
        </div>

        <div className="card" style={styles.metricCard}>
          <span style={styles.cardEmoji}>📈</span>
          <div style={styles.metricText}>
            <span style={styles.metricValue}>
              {metrics.worstDay.value > 0 ? `${metrics.worstDay.value.toFixed(1)} kg` : "N/A"}
            </span>
            <span style={styles.metricLabel}>Worst Day (Highest)</span>
            {metrics.worstDay.date && (
              <span style={styles.metricDate}>{formatDateLabel(metrics.worstDay.date)}</span>
            )}
          </div>
        </div>

        <div className="card" style={styles.metricCard}>
          <span style={styles.cardEmoji}>📊</span>
          <div style={styles.metricText}>
            <span style={styles.metricValue}>{metrics.sevenDayAverage.toFixed(1)} kg</span>
            <span style={styles.metricLabel}>7-Day Avg Emissions</span>
          </div>
        </div>

        <div className="card" style={styles.metricCard}>
          <span style={styles.cardEmoji}>🌿</span>
          <div style={styles.metricText}>
            <span style={styles.metricValue}>{metrics.monthlyTotal.toFixed(1)} kg</span>
            <span style={styles.metricLabel}>Current Month Total</span>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid-2" style={{ marginBottom: "2rem" }}>
        <div className="card">
          <h3 style={styles.chartTitle}>30-Day Carbon Trend</h3>
          <div style={styles.chartWrapper}>
            <Line data={lineData} options={lineOptions} />
          </div>
        </div>

        <div className="card">
          <h3 style={styles.chartTitle}>14-Day Category Breakdown</h3>
          <div style={styles.chartWrapper}>
            <Bar data={barData} options={barOptions} />
          </div>
        </div>
      </div>

      {/* Heatmap Section */}
      <div className="card">
        <Heatmap data={heatmapData} budget={currentBudget} />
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
  error: {
    textAlign: "center",
    padding: "3rem",
    color: "var(--color-red)",
    fontWeight: 600
  },
  metricsGrid: {
    marginBottom: "1rem"
  },
  metricCard: {
    display: "flex",
    alignItems: "center",
    gap: "1rem",
    padding: "1.25rem"
  },
  cardEmoji: {
    fontSize: "2.25rem"
  },
  metricText: {
    display: "flex",
    flexDirection: "column"
  },
  metricValue: {
    fontSize: "1.5rem",
    fontWeight: 800,
    lineHeight: 1.1,
    color: "var(--text-primary)"
  },
  metricLabel: {
    fontSize: "0.8rem",
    color: "var(--text-secondary)",
    fontWeight: 500,
    marginTop: "2px"
  },
  metricDate: {
    fontSize: "0.7rem",
    color: "var(--text-muted)"
  },
  chartTitle: {
    fontSize: "1.1rem",
    marginBottom: "1rem",
    color: "var(--text-primary)"
  },
  chartWrapper: {
    height: "260px",
    position: "relative"
  }
};
