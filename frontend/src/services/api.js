// API Client Service for EcoTrack

const API_BASE = ""; // Handled by Vite proxy during development

async function request(endpoint, options = {}) {
  const token = localStorage.getItem("ecotrack_token");
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers,
  };

  const response = await fetch(`${API_BASE}${endpoint}`, config);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Request failed with status ${response.status}`);
  }

  // Handle blob responses (e.g. PDF report download)
  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/pdf")) {
    return response.blob();
  }

  return response.json();
}

export const api = {
  // Authentication
  async register(name, email, password) {
    const data = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
    if (data.token) {
      localStorage.setItem("ecotrack_token", data.token);
      localStorage.setItem("ecotrack_user", JSON.stringify(data));
    }
    return data;
  },

  async login(email, password) {
    const data = await request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    if (data.token) {
      localStorage.setItem("ecotrack_token", data.token);
      localStorage.setItem("ecotrack_user", JSON.stringify(data));
    }
    return data;
  },

  logout() {
    localStorage.removeItem("ecotrack_token");
    localStorage.removeItem("ecotrack_user");
  },

  getCurrentUser() {
    const userStr = localStorage.getItem("ecotrack_user");
    return userStr ? JSON.parse(userStr) : null;
  },

  // Carbon Budget
  async updateBudget(carbonBudget) {
    const data = await request("/api/user/budget", {
      method: "PUT",
      body: JSON.stringify({ carbonBudget }),
    });
    // Update local user state budget
    const currentUser = this.getCurrentUser();
    if (currentUser) {
      currentUser.carbonBudget = data.carbonBudget;
      localStorage.setItem("ecotrack_user", JSON.stringify(currentUser));
    }
    return data;
  },

  // Habit Logger
  async logTravel(date, transportType, distance, passengers) {
    return request("/api/activity/travel", {
      method: "POST",
      body: JSON.stringify({ date, transportType, distance, passengers }),
    });
  },

  async logFood(date, dietCategory, foodWaste) {
    return request("/api/activity/food", {
      method: "POST",
      body: JSON.stringify({ date, dietCategory, foodWaste }),
    });
  },

  async logEnergy(date, electricity, appliances, renewable) {
    return request("/api/activity/energy", {
      method: "POST",
      body: JSON.stringify({ date, electricity, appliances, renewable }),
    });
  },

  // Dashboard
  async getDashboard(date) {
    const dateParam = date ? `?date=${date}` : "";
    return request(`/api/dashboard${dateParam}`);
  },

  // Analytics & History
  async getHistory() {
    return request("/api/history");
  },

  // AI Suggestions
  async getSuggestions(refresh = false) {
    const refreshParam = refresh ? "?refresh=true" : "";
    return request(`/api/suggestions${refreshParam}`);
  },

  // Badges & Gamification
  async getBadges() {
    return request("/api/badges");
  },

  // Report Export
  async downloadReport() {
    const blob = await request("/api/report");
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `EcoTrack_Report_${new Date().toISOString().split('T')[0]}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  }
};
