🌱 EcoTrack - Personal Carbon Footprint Tracker

EcoTrack is a full-stack web application that helps users monitor, analyze, and reduce their carbon footprint through daily habit tracking, interactive analytics, and AI-powered sustainability recommendations.

🚀 Features

* 🔐 Secure User Authentication with Firebase
* 🚗 Travel Emission Tracking
* 🍽️ Food Carbon Footprint Calculation
* ⚡ Energy Consumption Monitoring
* 📊 Interactive Dashboard & Charts
* 🎯 Personal Carbon Budget Tracking
* 🤖 AI-Powered Eco-Friendly Suggestions
* 📈 Carbon Footprint History & Trends
* 🔥 Streak Tracking System
* 🏆 Achievement Badges
* 📅 30-Day Heatmap Calendar
* 📄 Exportable Environmental Reports

🛠️ Technology Stack

Frontend

* React.js
* Vite
* Chart.js
* CSS / Responsive Design

Backend

* Flask (Python)
* REST APIs

Database & Authentication

* Firebase Firestore
* Firebase Authentication

AI & External APIs

* Groq API (Llama 3.3 70B Versatile)
* Carbon Interface API

📂 Project Structure
EcoTrack/
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── backend/
│   ├── app.py
│   ├── routes/
│   ├── services/
│   └── requirements.txt
│
└── README.md
📌 How It Works

1. Users log daily travel, food, and energy activities.
2. The system calculates CO₂ emissions using scientific emission factors.
3. Data is securely stored in Firebase Firestore.
4. Dashboard visualizes emissions using charts and gauges.
5. AI generates personalized recommendations to reduce emissions.
6. Users earn badges and maintain streaks by following eco-friendly habits.

🎯 Key Modules

Travel Tracker

Calculate emissions based on:

* Vehicle Type
* Distance Travelled
* Carpool Passengers

Food Tracker

Track emissions from:

* Meat-Based Diet
* Omnivore Diet
* Vegetarian Diet
* Vegan Diet

Energy Tracker

Monitor:

* Electricity Usage
* Appliance Consumption
* Renewable Energy Usage

AI Suggestions

Generate personalized recommendations such as:

* Using public transport
* Reducing food waste
* Switching to renewable energy

📊 Dashboard Analytics

* Daily Carbon Footprint
* Weekly Average
* Monthly Total
* Best & Worst Day Analysis
* Budget Comparison
* Trend Visualizations
