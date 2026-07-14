import requests
from config import Config

# Carbon Coefficients (in kg CO2e per unit)
TRAVEL_COEFFICIENTS = {
    "Petrol Car": 0.18,        # per km
    "Diesel Car": 0.20,        # per km
    "Electric Vehicle": 0.05,  # per km
    "Bus": 0.08,               # per passenger-km
    "Train": 0.04,             # per passenger-km
    "Bicycle": 0.0,            # zero emissions
    "Walking": 0.0             # zero emissions
}

DIET_COEFFICIENTS = {
    "Meat Heavy": 8.0,         # kg CO2e per day
    "Omnivore": 5.0,           # kg CO2e per day
    "Vegetarian": 2.5,         # kg CO2e per day
    "Vegan": 1.5               # kg CO2e per day
}

# Average grid electricity emission factor (kg CO2e per kWh)
GRID_ELECTRICITY_FACTOR = 0.385

# Wattage of standard appliances (in kW)
APPLIANCE_WATTAGE = {
    "Air Conditioner": 1.5,
    "Refrigerator": 0.15,
    "Washing Machine": 0.5,
    "Television": 0.1,
    "Laptop/Computer": 0.08
}

# In-memory cache to store resolved vehicle_model_ids
VEHICLE_MODEL_CACHE = {
    "Petrol Car": None,
    "Diesel Car": None,
    "Electric Vehicle": None
}

def get_carbon_interface_model_id(transport_type):
    """
    Queries the Carbon Interface API to find a model ID for representative vehicles.
    Petrol Car -> Toyota Corolla
    Diesel Car -> Volkswagen Golf
    Electric Vehicle -> Tesla Model 3
    Uses in-memory caching to avoid repeated API requests.
    """
    if not Config.CARBON_INTERFACE_API_KEY:
        return None

    if VEHICLE_MODEL_CACHE.get(transport_type):
        return VEHICLE_MODEL_CACHE[transport_type]

    headers = {
        "Authorization": f"Bearer {Config.CARBON_INTERFACE_API_KEY}",
        "Content-Type": "application/json"
    }

    make_name = ""
    model_name = ""
    if transport_type == "Petrol Car":
        make_name, model_name = "Toyota", "Corolla"
    elif transport_type == "Diesel Car":
        make_name, model_name = "Volkswagen", "Golf"
    elif transport_type == "Electric Vehicle":
        make_name, model_name = "Tesla", "Model 3"
    else:
        return None

    try:
        # 1. Fetch makes to get the make_id
        res = requests.get("https://www.carboninterface.com/api/v1/vehicle_makes", headers=headers, timeout=5)
        if res.status_code != 200:
            print(f"[Carbon Interface API] Get makes returned status {res.status_code}")
            return None
            
        makes = res.json()
        make_id = None
        for m in makes:
            data = m.get("data", {})
            attributes = data.get("attributes", {})
            if attributes.get("name", "").lower() == make_name.lower():
                make_id = data.get("id")
                break

        if not make_id:
            print(f"[Carbon Interface API] Make '{make_name}' not found in database.")
            return None

        # 2. Fetch models for make_id
        res = requests.get(f"https://www.carboninterface.com/api/v1/vehicle_makes/{make_id}/vehicle_models", headers=headers, timeout=5)
        if res.status_code != 200:
            print(f"[Carbon Interface API] Get models returned status {res.status_code}")
            return None
            
        models = res.json()
        model_id = None
        for mod in models:
            data = mod.get("data", {})
            attributes = data.get("attributes", {})
            name = attributes.get("name", "").lower()
            if model_name.lower() in name:
                model_id = data.get("id")
                break

        if model_id:
            print(f"[Carbon Interface API] Resolved {transport_type} model ID: {model_id}")
            VEHICLE_MODEL_CACHE[transport_type] = model_id
            return model_id
        else:
            print(f"[Carbon Interface API] Model '{model_name}' not found for make '{make_name}'.")

    except Exception as e:
        print(f"[Carbon Interface API] Error resolving vehicle model for {transport_type}: {e}")

    return None

def calculate_travel_emissions(transport_type, distance, passengers=1):
    """
    Calculates carbon emissions for travel.
    Queries the Carbon Interface API for vehicle travel if key is set,
    otherwise falls back to predefined local coefficients.
    For personal cars, emissions are divided by the number of passengers (carpooling).
    """
    distance = float(distance)
    passengers = int(passengers) if passengers and int(passengers) > 0 else 1
    is_car = transport_type in ["Petrol Car", "Diesel Car", "Electric Vehicle"]

    if is_car and Config.CARBON_INTERFACE_API_KEY:
        model_id = get_carbon_interface_model_id(transport_type)
        if model_id:
            try:
                headers = {
                    "Authorization": f"Bearer {Config.CARBON_INTERFACE_API_KEY}",
                    "Content-Type": "application/json"
                }
                payload = {
                    "type": "vehicle",
                    "distance_unit": "km",
                    "distance_value": distance,
                    "vehicle_model_id": model_id
                }
                res = requests.post("https://www.carboninterface.com/api/v1/estimates", json=payload, headers=headers, timeout=5)
                if res.status_code == 201:
                    data = res.json()
                    carbon_kg = data.get("data", {}).get("attributes", {}).get("carbon_kg")
                    if carbon_kg is not None:
                        # Return emissions divided by passengers for carpooling
                        return float(carbon_kg) / passengers
                else:
                    print(f"[Carbon Interface API] Estimate request returned status {res.status_code}: {res.text}")
            except Exception as e:
                print(f"[Carbon Interface API] Exception during estimate calculation: {e}")

    # Local Coefficient Fallback / Non-car travel modes
    if transport_type not in TRAVEL_COEFFICIENTS:
        raise ValueError(f"Unknown transport type: {transport_type}")

    coefficient = TRAVEL_COEFFICIENTS[transport_type]
    if is_car:
        return (coefficient * distance) / passengers
    else:
        return coefficient * distance

def calculate_food_emissions(diet_category, food_waste=False):
    """
    Calculates carbon emissions for daily food consumption.
    Applies a 10% penalty if food waste is selected.
    """
    if diet_category not in DIET_COEFFICIENTS:
        raise ValueError(f"Unknown diet category: {diet_category}")
        
    base_emissions = DIET_COEFFICIENTS[diet_category]
    penalty = 1.10 if food_waste else 1.00
    
    return base_emissions * penalty

def calculate_energy_emissions(electricity_kwh, appliance_hours=None, renewable=False):
    """
    Calculates emissions from electricity and appliance use.
    If renewable toggle is true, grid electricity emissions are 0.
    """
    if renewable:
        return 0.0
        
    electricity_kwh = float(electricity_kwh) if electricity_kwh else 0.0
    
    # Calculate electricity emissions
    emissions = electricity_kwh * GRID_ELECTRICITY_FACTOR
    
    # Calculate appliance emissions (hours * kW * factor)
    if appliance_hours and isinstance(appliance_hours, dict):
        for appliance, hours in appliance_hours.items():
            if appliance in APPLIANCE_WATTAGE:
                hours_float = float(hours) if hours else 0.0
                kw = APPLIANCE_WATTAGE[appliance]
                appliance_kwh = hours_float * kw
                emissions += appliance_kwh * GRID_ELECTRICITY_FACTOR
                
    return emissions
