# Architecture Overview

## System Architecture

```
┌─────────────┐      ┌─────────────┐      ┌─────────────┐
│  Frontend   │──────│  Backend    │──────│ ML Service  │
│  React+Vite │      │  Express    │      │   Flask     │
│  Port 5173  │      │  Port 5000  │      │  Port 5001  │
└─────────────┘      └─────────────┘      └─────────────┘
                            │
                            ▼
                    ┌─────────────┐
                    │   MongoDB   │
                    │  Port 27017 │
                    └─────────────┘
```

## Technology Stack

### Frontend
- **React 18** - UI framework
- **Vite** - Build tool and dev server
- **Tailwind CSS** - Styling
- **React Router** - Client-side routing
- **Axios** - HTTP client
- **Recharts** - Data visualization

### Backend
- **Node.js** - Runtime
- **Express** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **bcryptjs** - Password hashing

### ML Service
- **Python 3.8+** - Runtime
- **Flask** - Web framework
- **scikit-learn** - ML library
- **pandas/numpy** - Data processing
- **RandomForestRegressor** - Prediction model

## Data Flow

1. User submits trip preferences via frontend
2. Frontend sends POST to `/api/trip`
3. Backend saves trip to MongoDB
4. User requests budget recommendation
5. Backend calls ML service `/predict-budget`
6. ML service returns budget breakdown
7. Backend saves budget to trip document
8. Frontend displays budget and generates itinerary

## Database Schema

### User
- name: String
- email: String (unique)
- password: String (hashed)
- timestamps

### Trip
- user: ObjectId (ref: User)
- destination: String
- duration: Number
- budget: Object {total, travel, stay, food, activities}
- actualBudget: Number
- season: Enum
- accommodation: Enum
- transport: Enum
- activities: Array[String]
- itinerary: Object {days[], totalCost}
- timestamps

## API Endpoints

### Authentication
- `POST /api/auth/register` - Create user account
- `POST /api/auth/login` - Authenticate user
- `GET /api/auth/me` - Get current user

### Trips
- `POST /api/trip` - Create new trip
- `GET /api/trip` - Get user's trips
- `GET /api/trip/:id` - Get specific trip
- `POST /api/trip/:id/itinerary` - Generate itinerary

### Recommendations
- `GET /api/recommendation/:tripId` - Get budget recommendation

## ML Model

### Features
- Destination (encoded)
- Duration
- Season (encoded)
- Accommodation type (encoded)
- Transport type (encoded)
- Activities count

### Output
- Total budget
- Travel cost
- Stay cost
- Food cost
- Activities cost

### Training
- Synthetic dataset: 1000+ samples
- Algorithm: Random Forest Regressor
- Auto-trains on service startup
- Fallback calculation if ML service unavailable

## Security

- JWT token-based authentication
- Password hashing with bcrypt
- Protected routes with middleware
- CORS enabled for frontend origin
- Input validation on backend

## Error Handling

- Backend fallback if ML service fails
- Frontend error boundaries
- API error responses with messages
- Automatic token refresh handling

