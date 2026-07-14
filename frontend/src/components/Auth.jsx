import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function Auth() {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [localError, setLocalError] = useState("");

  const { login, register, loading } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");

    if (!email || !password) {
      setLocalError("Email and password are required.");
      return;
    }

    if (isRegister && !name) {
      setLocalError("Name is required for registration.");
      return;
    }

    try {
      if (isRegister) {
        await register(name, email, password);
      } else {
        await login(email, password);
      }
    } catch (err) {
      setLocalError(err.message || "Authentication failed. Try again.");
    }
  };

  return (
    <div style={styles.container} className="animate-fade-in">
      <div className="card" style={styles.authCard}>
        <div style={styles.logoSection}>
          <span style={styles.logoIcon}>🌱</span>
          <h1 style={styles.logoText}>EcoTrack</h1>
          <p style={styles.tagline}>Personal Carbon Footprint Tracker</p>
        </div>

        <h2 style={styles.formTitle}>
          {isRegister ? "Create Your Account" : "Sign In to Your Account"}
        </h2>

        {localError && <div style={styles.errorBox}>{localError}</div>}

        <form onSubmit={handleSubmit} style={styles.form}>
          {isRegister && (
            <div className="input-group">
              <label htmlFor="name" className="input-label">Full Name</label>
              <input
                type="text"
                id="name"
                name="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John Doe"
                className="input-field"
                required
              />
            </div>
          )}

          <div className="input-group">
            <label htmlFor="email" className="input-label">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field"
              autoComplete="email"
              required
            />
          </div>

          <div className="input-group">
            <label htmlFor="password" className="input-label">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input-field"
              autoComplete={isRegister ? "new-password" : "current-password"}
              required
            />
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary" style={styles.submitBtn}>
            {loading ? "Authenticating..." : isRegister ? "Create Account 🌱" : "Sign In ✓"}
          </button>
        </form>

        <div style={styles.toggleRow}>
          {isRegister ? (
            <p style={styles.toggleText}>
              Already have an account?{" "}
              <button onClick={() => { setIsRegister(false); setLocalError(""); }} style={styles.toggleBtn}>
                Sign In
              </button>
            </p>
          ) : (
            <p style={styles.toggleText}>
              Don't have an account?{" "}
              <button onClick={() => { setIsRegister(true); setLocalError(""); }} style={styles.toggleBtn}>
                Sign Up
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "80vh",
    padding: "1rem"
  },
  authCard: {
    maxWidth: "420px",
    width: "100%",
    padding: "2.5rem 2rem"
  },
  logoSection: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    marginBottom: "2rem",
    textAlign: "center"
  },
  logoIcon: {
    fontSize: "3rem",
    marginBottom: "0.25rem"
  },
  logoText: {
    fontFamily: "var(--font-heading)",
    fontSize: "1.8rem",
    fontWeight: 800,
    color: "var(--primary)"
  },
  tagline: {
    fontSize: "0.85rem",
    color: "var(--text-secondary)",
    fontWeight: 500,
    marginTop: "2px"
  },
  formTitle: {
    fontSize: "1.25rem",
    fontWeight: 700,
    marginBottom: "1.5rem",
    textAlign: "center",
    color: "var(--text-primary)"
  },
  form: {
    display: "flex",
    flexDirection: "column"
  },
  submitBtn: {
    width: "100%",
    padding: "0.85rem",
    marginTop: "0.5rem"
  },
  errorBox: {
    padding: "0.75rem 1rem",
    background: "rgba(231, 76, 60, 0.1)",
    color: "var(--color-red)",
    border: "1px solid var(--color-red)",
    borderRadius: "var(--border-radius-sm)",
    marginBottom: "1.25rem",
    fontSize: "0.85rem",
    fontWeight: 600,
    textAlign: "center"
  },
  toggleRow: {
    marginTop: "1.5rem",
    textAlign: "center"
  },
  toggleText: {
    fontSize: "0.9rem",
    color: "var(--text-secondary)"
  },
  toggleBtn: {
    background: "none",
    border: "none",
    color: "var(--primary)",
    fontWeight: 700,
    cursor: "pointer",
    fontSize: "0.9rem",
    textDecoration: "underline",
    padding: 0
  }
};
