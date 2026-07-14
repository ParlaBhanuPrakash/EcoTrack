import React, { useState, useEffect } from "react";
import { api } from "../services/api";

export default function ExportReport() {
  const [downloading, setDownloading] = useState(false);
  const [monthlyTotal, setMonthlyTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchStats = async () => {
    try {
      const data = await api.getDashboard();
      setMonthlyTotal(data.monthlyTotal || 0);
    } catch (err) {
      // Quietly fail or set a minor error (e.g. if logging out)
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleDownload = async () => {
    setDownloading(true);
    setError("");
    try {
      await api.downloadReport();
    } catch (err) {
      setError("Failed to download PDF report. Make sure backend is running.");
    } finally {
      setDownloading(false);
    }
  };

  // Equivalents formulas based on accumulative monthly total
  // 1 tree absorbs ~20 kg CO2e per year.
  // 1 km driven in petrol car = 0.18 kg CO2e.
  // 1 kWh grid electricity = 0.385 kg CO2e.
  const treesNeeded = monthlyTotal / 20.0;
  const kmDriven = monthlyTotal / 0.18;
  const electricityKwh = monthlyTotal / 0.385;

  if (loading) {
    return <div style={{ textAlign: "center", padding: "1rem", color: "var(--text-secondary)" }}>Loading carbon equivalents...</div>;
  }

  return (
    <div className="card animate-fade-in" style={styles.card}>
      <h2 style={styles.title}>📄 Monthly Carbon Report & Offset equivalents</h2>
      <p style={styles.subtitle}>Download a comprehensive PDF report showing daily footprint details, category distributions, and AI sustainability advice.</p>
      
      {error && <div style={styles.errorBox}>{error}</div>}

      <div className="grid-3" style={styles.equivalentsGrid}>
        <div style={styles.equivCard}>
          <span style={styles.equivEmoji}>🌲</span>
          <h4 style={styles.equivValue}>{treesNeeded.toFixed(2)}</h4>
          <span style={styles.equivLabel}>Trees Needed</span>
          <p style={styles.equivDesc}>Number of mature trees required to grow for a whole year to offset your monthly emissions.</p>
        </div>

        <div style={styles.equivCard}>
          <span style={styles.equivEmoji}>🚗</span>
          <h4 style={styles.equivValue}>{Math.round(kmDriven)} km</h4>
          <span style={styles.equivLabel}>Driving Equivalent</span>
          <p style={styles.equivDesc}>Equivalent distance driven in a standard petrol passenger car producing matching emissions.</p>
        </div>

        <div style={styles.equivCard}>
          <span style={styles.equivEmoji}>💡</span>
          <h4 style={styles.equivValue}>{Math.round(electricityKwh)} kWh</h4>
          <span style={styles.equivLabel}>Electricity Equivalent</span>
          <p style={styles.equivDesc}>Equivalent grid electricity required to power a standard household for matching emissions.</p>
        </div>
      </div>

      <button
        onClick={handleDownload}
        disabled={downloading}
        className="btn btn-primary"
        style={styles.downloadBtn}
      >
        {downloading ? "Generating PDF..." : "📥 Download Full PDF Report"}
      </button>
    </div>
  );
}

const styles = {
  card: {
    padding: "2rem",
    marginTop: "1.5rem"
  },
  title: {
    color: "var(--primary)"
  },
  subtitle: {
    color: "var(--text-secondary)",
    fontSize: "0.95rem",
    marginBottom: "2rem"
  },
  equivalentsGrid: {
    marginBottom: "2.5rem"
  },
  equivCard: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
    padding: "1.5rem",
    borderRadius: "var(--border-radius-md)",
    background: "var(--bg-primary)",
    border: "1px solid var(--border-color)"
  },
  equivEmoji: {
    fontSize: "3rem",
    marginBottom: "0.5rem"
  },
  equivValue: {
    fontFamily: "var(--font-heading)",
    fontSize: "2rem",
    fontWeight: 800,
    color: "var(--text-primary)",
    lineHeight: 1.1,
    marginBottom: "0.25rem"
  },
  equivLabel: {
    fontWeight: 700,
    fontSize: "0.9rem",
    color: "var(--primary)",
    marginBottom: "0.5rem",
    textTransform: "uppercase",
    letterSpacing: "0.05em"
  },
  equivCardLabel: {
    fontWeight: 700,
    fontSize: "0.9rem",
    color: "var(--primary)",
    marginBottom: "0.5rem",
    textTransform: "uppercase",
    letterSpacing: "0.05em"
  },
  equivDesc: {
    fontSize: "0.75rem",
    color: "var(--text-secondary)",
    lineHeight: 1.4
  },
  downloadBtn: {
    width: "100%",
    padding: "1rem",
    fontSize: "1.05rem"
  },
  errorBox: {
    padding: "1rem",
    background: "rgba(231, 76, 60, 0.1)",
    color: "var(--color-red)",
    border: "1px solid var(--color-red)",
    borderRadius: "var(--border-radius-sm)",
    marginBottom: "1.5rem",
    textAlign: "center"
  }
};
