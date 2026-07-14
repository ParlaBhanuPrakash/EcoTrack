import React, { useState } from "react";
import { api } from "../services/api";

export default function HabitLogger({ onLogSuccess }) {
  const [activeTab, setActiveTab] = useState("travel");
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  
  // Date picker (defaults to today's date)
  const [logDate, setLogDate] = useState(new Date().toISOString().split('T')[0]);

  // Travel state
  const [transportType, setTransportType] = useState("Petrol Car");
  const [distance, setDistance] = useState("10");
  const [passengers, setPassengers] = useState("1");

  // Food state
  const [dietCategory, setDietCategory] = useState("Omnivore");
  const [foodWaste, setFoodWaste] = useState(false);

  // Energy state
  const [electricity, setElectricity] = useState("5");
  const [renewable, setRenewable] = useState(false);
  const [appliances, setAppliances] = useState({
    "Air Conditioner": 0,
    "Refrigerator": 0,
    "Washing Machine": 0,
    "Television": 0,
    "Laptop/Computer": 0
  });

  const handleApplianceChange = (name, value) => {
    const val = parseFloat(value) || 0;
    setAppliances(prev => ({
      ...prev,
      [name]: Math.max(0, val)
    }));
  };

  const handleLogSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
      // Send logs in parallel to the respective endpoints
      const travelPromise = api.logTravel(
        logDate,
        transportType,
        parseFloat(distance) || 0,
        parseInt(passengers) || 1
      );

      const foodPromise = api.logFood(
        logDate,
        dietCategory,
        foodWaste
      );

      // Clean appliance list to exclude 0 hours
      const activeAppliances = {};
      Object.entries(appliances).forEach(([name, hours]) => {
        if (hours > 0) {
          activeAppliances[name] = hours;
        }
      });

      const energyPromise = api.logEnergy(
        logDate,
        parseFloat(electricity) || 0,
        activeAppliances,
        renewable
      );

      await Promise.all([travelPromise, foodPromise, energyPromise]);

      setSuccessMsg("Success! Activities logged, carbon footprint computed, and streaks updated.");
      if (onLogSuccess) {
        onLogSuccess();
      }
      
      // Reset inputs to default values
      setDistance("10");
      setPassengers("1");
      setElectricity("5");
      setRenewable(false);
      setFoodWaste(false);
      setAppliances({
        "Air Conditioner": 0,
        "Refrigerator": 0,
        "Washing Machine": 0,
        "Television": 0,
        "Laptop/Computer": 0
      });
      
    } catch (err) {
      setErrorMsg(err.message || "Failed to log daily activities.");
    } finally {
      setLoading(false);
    }
  };

  const isCarSelected = ["Petrol Car", "Diesel Car", "Electric Vehicle"].includes(transportType);

  return (
    <div className="card animate-fade-in" style={styles.loggerCard}>
      <h2 style={styles.title}>🌱 Log Your Daily Habits</h2>
      <p style={styles.subtitle}>Select the modules below to enter details for the date: 
        <input 
          type="date" 
          value={logDate} 
          onChange={(e) => setLogDate(e.target.value)} 
          style={styles.datePicker}
        />
      </p>

      {/* Tabs Menu */}
      <div className="tab-header" style={{ marginBottom: "1rem" }}>
        <button
          type="button"
          onClick={() => setActiveTab("travel")}
          className={`tab-btn ${activeTab === "travel" ? "active" : ""}`}
        >
          🚗 Travel
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("food")}
          className={`tab-btn ${activeTab === "food" ? "active" : ""}`}
        >
          🍲 Diet & Food
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("energy")}
          className={`tab-btn ${activeTab === "energy" ? "active" : ""}`}
        >
          ⚡ Home Energy
        </button>
      </div>

      <form onSubmit={handleLogSubmit} style={styles.form}>
        
        {/* TRAVEL MODULE */}
        {activeTab === "travel" && (
          <div className="animate-fade-in" style={styles.moduleWrapper}>
            <div className="input-group">
              <label className="input-label">Transportation Mode</label>
              <select
                value={transportType}
                onChange={(e) => setTransportType(e.target.value)}
                className="input-field"
              >
                <option value="Petrol Car">Petrol Car 🚗</option>
                <option value="Diesel Car">Diesel Car 🚙</option>
                <option value="Electric Vehicle">Electric Vehicle ⚡🚗</option>
                <option value="Bus">Public Bus 🚌</option>
                <option value="Train">Metro/Train 🚊</option>
                <option value="Bicycle">Bicycle 🚲</option>
                <option value="Walking">Walking 🚶</option>
              </select>
            </div>

            <div className="input-group">
              <label className="input-label">Distance Traveled (km)</label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={distance}
                onChange={(e) => setDistance(e.target.value)}
                className="input-field"
                required
              />
            </div>

            {isCarSelected && (
              <div className="input-group">
                <label className="input-label">Passengers (Carpooling Split)</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={passengers}
                  onChange={(e) => setPassengers(e.target.value)}
                  className="input-field"
                />
                <span style={styles.helperText}>Calculated vehicle footprint is divided by passengers.</span>
              </div>
            )}
            
            <button type="button" onClick={() => setActiveTab("food")} style={styles.nextBtn}>
              Next: Diet Module ➔
            </button>
          </div>
        )}

        {/* DIET MODULE */}
        {activeTab === "food" && (
          <div className="animate-fade-in" style={styles.moduleWrapper}>
            <div className="input-group">
              <label className="input-label">Diet Category (Daily Average)</label>
              <select
                value={dietCategory}
                onChange={(e) => setDietCategory(e.target.value)}
                className="input-field"
              >
                <option value="Meat Heavy">Meat Heavy (High Carbon) 🥩</option>
                <option value="Omnivore">Omnivore (Balanced Diet) 🍳</option>
                <option value="Vegetarian">Vegetarian (No Meat) 🧀</option>
                <option value="Vegan">Vegan (100% Plant-Based) 🥗</option>
              </select>
            </div>

            <div style={styles.checkboxGroup}>
              <input
                type="checkbox"
                id="foodWaste"
                checked={foodWaste}
                onChange={(e) => setFoodWaste(e.target.checked)}
                style={styles.checkbox}
              />
              <label htmlFor="foodWaste" style={styles.checkboxLabel}>
                <strong>I had food waste today</strong> (+10% emission penalty)
              </label>
            </div>

            <div style={styles.btnRow}>
              <button type="button" onClick={() => setActiveTab("travel")} style={styles.backBtn}>
                Back
              </button>
              <button type="button" onClick={() => setActiveTab("energy")} style={styles.nextBtn}>
                Next: Energy Module ➔
              </button>
            </div>
          </div>
        )}

        {/* ENERGY MODULE */}
        {activeTab === "energy" && (
          <div className="animate-fade-in" style={styles.moduleWrapper}>
            <div className="input-group">
              <label className="input-label">Electricity Consumption (kWh)</label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={electricity}
                onChange={(e) => setElectricity(e.target.value)}
                className="input-field"
                required
              />
            </div>

            <div style={styles.checkboxGroup}>
              <input
                type="checkbox"
                id="renewable"
                checked={renewable}
                onChange={(e) => setRenewable(e.target.checked)}
                style={styles.checkbox}
              />
              <label htmlFor="renewable" style={styles.checkboxLabel}>
                <strong>Clean / Renewable Energy Source</strong> (100% emission reduction offset)
              </label>
            </div>

            <h3 style={styles.subSubTitle}>🔌 Appliance Tracking (Hours used today)</h3>
            <div style={styles.applianceGrid}>
              {Object.keys(appliances).map((name) => (
                <div key={name} className="input-group" style={{ marginBottom: "0.75rem" }}>
                  <label className="input-label" style={{ fontSize: "0.85rem" }}>{name}</label>
                  <input
                    type="number"
                    min="0"
                    max="24"
                    step="0.5"
                    value={appliances[name]}
                    onChange={(e) => handleApplianceChange(name, e.target.value)}
                    className="input-field"
                    style={{ padding: "0.5rem 0.75rem" }}
                  />
                </div>
              ))}
            </div>

            <div style={styles.btnRow}>
              <button type="button" onClick={() => setActiveTab("food")} style={styles.backBtn}>
                Back
              </button>
              <button type="submit" disabled={loading} className="btn btn-primary" style={styles.submitBtn}>
                {loading ? "Calculating..." : "Submit Daily Logs 🌱"}
              </button>
            </div>
          </div>
        )}

        {successMsg && <div style={styles.successBox}>{successMsg}</div>}
        {errorMsg && <div style={styles.errorBox}>{errorMsg}</div>}
      </form>
    </div>
  );
}

const styles = {
  loggerCard: {
    maxWidth: "600px",
    margin: "0 auto"
  },
  title: {
    marginBottom: "0.25rem",
    color: "var(--primary)"
  },
  subtitle: {
    color: "var(--text-secondary)",
    fontSize: "0.9rem",
    marginBottom: "1.5rem",
    display: "flex",
    alignItems: "center",
    gap: "0.5rem",
    flexWrap: "wrap"
  },
  datePicker: {
    padding: "0.25rem 0.5rem",
    border: "1px solid var(--border-color)",
    borderRadius: "var(--border-radius-sm)",
    fontFamily: "var(--font-body)",
    color: "var(--text-primary)",
    background: "var(--bg-surface-solid)",
    fontSize: "0.9rem",
    outline: "none"
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "1rem"
  },
  moduleWrapper: {
    display: "flex",
    flexDirection: "column"
  },
  helperText: {
    fontSize: "0.75rem",
    color: "var(--text-muted)",
    marginTop: "-0.25rem"
  },
  checkboxGroup: {
    display: "flex",
    alignItems: "center",
    gap: "0.5rem",
    margin: "0.5rem 0 1.25rem 0"
  },
  checkbox: {
    width: "18px",
    height: "18px",
    cursor: "pointer",
    accentColor: "var(--primary)"
  },
  checkboxLabel: {
    fontSize: "0.9rem",
    color: "var(--text-secondary)",
    cursor: "pointer"
  },
  subSubTitle: {
    fontSize: "1rem",
    marginTop: "1rem",
    marginBottom: "0.75rem",
    color: "var(--text-primary)"
  },
  applianceGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, 1fr)",
    gap: "1rem",
    marginBottom: "1.5rem"
  },
  btnRow: {
    display: "flex",
    gap: "1rem",
    marginTop: "1rem"
  },
  nextBtn: {
    background: "var(--primary)",
    color: "var(--bg-primary)",
    border: "none",
    padding: "0.75rem 1.5rem",
    borderRadius: "var(--border-radius-sm)",
    fontWeight: 600,
    fontFamily: "var(--font-heading)",
    cursor: "pointer",
    textAlign: "center"
  },
  backBtn: {
    background: "none",
    border: "1px solid var(--border-color)",
    color: "var(--text-primary)",
    padding: "0.75rem 1.5rem",
    borderRadius: "var(--border-radius-sm)",
    fontWeight: 600,
    fontFamily: "var(--font-heading)",
    cursor: "pointer"
  },
  submitBtn: {
    flex: 1,
    padding: "0.75rem 1.5rem"
  },
  successBox: {
    padding: "1rem",
    background: "rgba(46, 204, 113, 0.12)",
    color: "var(--color-green)",
    border: "1px solid var(--color-green)",
    borderRadius: "var(--border-radius-sm)",
    fontSize: "0.9rem",
    fontWeight: 600,
    textAlign: "center"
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
  }
};
