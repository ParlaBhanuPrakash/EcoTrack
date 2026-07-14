import unittest
import json
import time
import sys
import os

# Adjust path to import Flask app
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app import app
from config import Config

class TestEcoTrackBackend(unittest.TestCase):
    
    @classmethod
    def setUpClass(cls):
        # Force Config to use mock DB in testing to avoid affecting real databases
        Config.DEV_MODE = True
        cls.client = app.test_client()
        
        # Test accounts data
        cls.email = f"test_{int(time.time())}@example.com"
        cls.password = "password123"
        cls.name = "Test User"
        cls.token = None

    def test_01_register(self):
        """Test user registration endpoint"""
        payload = {
            "name": self.name,
            "email": self.email,
            "password": self.password
        }
        res = self.client.post("/api/auth/register", json=payload)
        self.assertEqual(res.status_code, 201)
        data = res.get_json()
        self.assertIn("token", data)
        self.assertIn("userId", data)
        self.assertEqual(data["name"], self.name)
        self.assertEqual(data["email"], self.email)
        
        # Store token for subsequent tests
        self.__class__.token = data["token"]

    def test_02_login(self):
        """Test user login endpoint"""
        payload = {
            "email": self.email,
            "password": self.password
        }
        res = self.client.post("/api/auth/login", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertIn("token", data)
        self.assertEqual(data["email"], self.email)

    def test_03_update_budget(self):
        """Test customizing carbon budget"""
        payload = {
            "carbonBudget": 6.5
        }
        headers = {"Authorization": f"Bearer {self.token}"}
        res = self.client.put("/api/user/budget", json=payload, headers=headers)
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data["carbonBudget"], 6.5)

    def test_04_log_activities(self):
        """Test logging travel, food, and energy emissions"""
        headers = {"Authorization": f"Bearer {self.token}"}
        date_str = "2026-07-13"
        
        # 1. Travel
        travel_payload = {
            "date": date_str,
            "transportType": "Petrol Car",
            "distance": 20,
            "passengers": 2
        }
        res_t = self.client.post("/api/activity/travel", json=travel_payload, headers=headers)
        self.assertEqual(res_t.status_code, 201)
        # Expected travel: (0.18 * 20) / 2 = 1.80
        self.assertAlmostEqual(res_t.get_json()["activity"]["emissionValue"], 1.8, places=3)
        
        # 2. Food
        food_payload = {
            "date": date_str,
            "dietCategory": "Vegetarian",
            "foodWaste": True
        }
        res_f = self.client.post("/api/activity/food", json=food_payload, headers=headers)
        self.assertEqual(res_f.status_code, 201)
        # Expected food: 2.5 * 1.1 = 2.75
        self.assertEqual(res_f.get_json()["activity"]["emissionValue"], 2.75)
        
        # 3. Energy
        energy_payload = {
            "date": date_str,
            "electricity": 8.0,
            "appliances": {
                "Television": 2.0,
                "Laptop/Computer": 5.0
            },
            "renewable": False
        }
        res_e = self.client.post("/api/activity/energy", json=energy_payload, headers=headers)
        self.assertEqual(res_e.status_code, 201)
        # Expected energy:
        # grid = 8.0 * 0.385 = 3.08
        # TV = 2.0 * 0.1 * 0.385 = 0.077
        # Laptop = 5.0 * 0.08 * 0.385 = 0.154
        # Total = 3.311
        self.assertAlmostEqual(res_e.get_json()["activity"]["emissionValue"], 3.311, places=3)

    def test_05_get_dashboard(self):
        """Test getting dashboard metrics"""
        headers = {"Authorization": f"Bearer {self.token}"}
        res = self.client.get("/api/dashboard?date=2026-07-13", headers=headers)
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        
        # Expected sum: 1.80 + 2.75 + 3.311 = 7.861
        self.assertAlmostEqual(data["todayEmissions"], 7.861, places=3)
        self.assertEqual(data["carbonBudget"], 6.5)
        self.assertEqual(data["budgetStatus"], "Red")  # 7.861 > 6.5 (exceeded)

    def test_06_get_history(self):
        """Test getting history charts aggregation"""
        headers = {"Authorization": f"Bearer {self.token}"}
        res = self.client.get("/api/history", headers=headers)
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertIn("lineChartData", data)
        self.assertIn("barChartData", data)
        self.assertIn("heatmapData", data)
        self.assertIn("metrics", data)

    def test_07_get_suggestions(self):
        """Test fetching suggestions from Advisor"""
        headers = {"Authorization": f"Bearer {self.token}"}
        res = self.client.get("/api/suggestions", headers=headers)
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertIn("recommendations", data)
        self.assertEqual(len(data["recommendations"]), 3)

    def test_08_get_badges(self):
        """Test retrieving streak count and awarded badges"""
        headers = {"Authorization": f"Bearer {self.token}"}
        res = self.client.get("/api/badges", headers=headers)
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertIn("badges", data)
        self.assertIn("streakCount", data)

    def test_09_get_report(self):
        """Test downloading PDF report"""
        headers = {"Authorization": f"Bearer {self.token}"}
        res = self.client.get("/api/report", headers=headers)
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.mimetype, "application/pdf")
        self.assertTrue(len(res.data) > 0)

if __name__ == "__main__":
    unittest.main()
