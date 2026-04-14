from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import LabelEncoder
import pickle
import os

app = Flask(__name__)
CORS(app)

model = None
label_encoders = {}
feature_columns = ['destination_encoded', 'duration', 'season_encoded', 'accommodation_encoded', 'transport_encoded', 'activities_count']

def generate_synthetic_data(n=1000):
    destinations = ['Paris', 'Tokyo', 'New York', 'London', 'Dubai', 'Barcelona', 'Rome', 'Bali', 'Sydney', 'Singapore']
    seasons = ['spring', 'summer', 'fall', 'winter']
    accommodations = ['hotel', 'hostel', 'airbnb', 'resort']
    transports = ['flight', 'train', 'bus', 'car']
    
    data = []
    for _ in range(n):
        destination = np.random.choice(destinations)
        duration = np.random.randint(3, 15)
        season = np.random.choice(seasons)
        accommodation = np.random.choice(accommodations)
        transport = np.random.choice(transports)
        activities_count = np.random.randint(1, 5)
        
        base_cost = 1000
        destination_multiplier = np.random.uniform(0.8, 2.0)
        season_multiplier = {'spring': 1.0, 'summer': 1.3, 'fall': 1.1, 'winter': 0.9}[season]
        accommodation_multiplier = {'hotel': 1.5, 'hostel': 0.8, 'airbnb': 1.2, 'resort': 2.0}[accommodation]
        transport_multiplier = {'flight': 1.5, 'train': 1.0, 'bus': 0.7, 'car': 0.9}[transport]
        
        total = base_cost * destination_multiplier * season_multiplier * accommodation_multiplier * transport_multiplier * (duration / 7) * (1 + activities_count * 0.1)
        total = int(total + np.random.normal(0, total * 0.1))
        
        travel = int(total * (0.25 + np.random.uniform(-0.05, 0.05)))
        stay = int(total * (0.4 + np.random.uniform(-0.05, 0.05)))
        food = int(total * (0.2 + np.random.uniform(-0.05, 0.05)))
        activities = total - travel - stay - food
        
        data.append({
            'destination': destination,
            'duration': duration,
            'season': season,
            'accommodation': accommodation,
            'transport': transport,
            'activities_count': activities_count,
            'total': total,
            'travel': travel,
            'stay': stay,
            'food': food,
            'activities': activities
        })
    
    return pd.DataFrame(data)

def train_model():
    global model, label_encoders
    
    df = generate_synthetic_data(1000)
    
    label_encoders['destination'] = LabelEncoder()
    label_encoders['season'] = LabelEncoder()
    label_encoders['accommodation'] = LabelEncoder()
    label_encoders['transport'] = LabelEncoder()
    
    df['destination_encoded'] = label_encoders['destination'].fit_transform(df['destination'])
    df['season_encoded'] = label_encoders['season'].fit_transform(df['season'])
    df['accommodation_encoded'] = label_encoders['accommodation'].fit_transform(df['accommodation'])
    df['transport_encoded'] = label_encoders['transport'].fit_transform(df['transport'])
    
    X = df[feature_columns]
    y = df[['total', 'travel', 'stay', 'food', 'activities']]
    
    model = RandomForestRegressor(n_estimators=100, random_state=42, max_depth=10)
    model.fit(X, y)
    
    print("Model trained successfully")
    return model

@app.route('/train', methods=['POST'])
def train():
    try:
        train_model()
        return jsonify({'message': 'Model trained successfully'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/predict-budget', methods=['POST'])
def predict_budget():
    global model, label_encoders
    
    if model is None:
        train_model()
    
    try:
        data = request.json
        destination = data.get('destination', 'Paris')
        duration = int(data.get('duration', 7))
        season = data.get('season', 'spring')
        accommodation = data.get('accommodation', 'hotel')
        transport = data.get('transport', 'flight')
        activities = data.get('activities', [])
        activities_count = len(activities) if isinstance(activities, list) else 1
        
        if destination not in label_encoders['destination'].classes_:
            destination = 'Paris'
        if season not in label_encoders['season'].classes_:
            season = 'spring'
        if accommodation not in label_encoders['accommodation'].classes_:
            accommodation = 'hotel'
        if transport not in label_encoders['transport'].classes_:
            transport = 'flight'
        
        destination_encoded = label_encoders['destination'].transform([destination])[0]
        season_encoded = label_encoders['season'].transform([season])[0]
        accommodation_encoded = label_encoders['accommodation'].transform([accommodation])[0]
        transport_encoded = label_encoders['transport'].transform([transport])[0]
        
        features = np.array([[destination_encoded, duration, season_encoded, accommodation_encoded, transport_encoded, activities_count]])
        prediction = model.predict(features)[0]
        
        total = max(int(prediction[0]), 100)
        travel = max(int(prediction[1]), 0)
        stay = max(int(prediction[2]), 0)
        food = max(int(prediction[3]), 0)
        activities_cost = max(int(prediction[4]), 0)
        
        if travel + stay + food + activities_cost != total:
            travel = int(total * 0.3)
            stay = int(total * 0.4)
            food = int(total * 0.2)
            activities_cost = total - travel - stay - food
        
        budget = {
            'total': total,
            'travel': travel,
            'stay': stay,
            'food': food,
            'activities': activities_cost
        }
        
        return jsonify({'budget': budget}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok'}), 200

if __name__ == '__main__':
    train_model()
    port = int(os.environ.get('PORT', 5001))
    app.run(host='0.0.0.0', port=port, debug=False)
