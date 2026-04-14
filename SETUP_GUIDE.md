# Setup and Run Guide

## Step 1: MongoDB Setup

### Windows

1. Download MongoDB Community Server from https://www.mongodb.com/try/download/community
2. Install MongoDB with default settings
3. MongoDB typically installs as a Windows service and starts automatically
4. Verify installation:
   ```powershell
   mongod --version
   ```
5. If MongoDB service is not running, start it:
   ```powershell
   net start MongoDB
   ```
6. Default connection: `mongodb://localhost:27017`

### macOS

1. Install using Homebrew:
   ```bash
   brew tap mongodb/brew
   brew install mongodb-community
   ```
2. Start MongoDB:
   ```bash
   brew services start mongodb-community
   ```
3. Verify:
   ```bash
   mongod --version
   ```

### Linux

1. Follow official MongoDB installation guide for your distribution
2. Start MongoDB service:
   ```bash
   sudo systemctl start mongod
   sudo systemctl enable mongod
   ```
3. Verify:
   ```bash
   mongod --version
   ```

### Verify MongoDB Connection

Open a new terminal and run:
```bash
mongosh
```

If connected, you'll see the MongoDB shell prompt.

## Step 2: Backend Setup

1. Navigate to backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create `.env` file in backend directory:
   ```
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/tourplanner
   JWT_SECRET=your-secret-key-change-in-production
   ```

4. Start the backend server:
   ```bash
   npm start
   ```

   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

5. Verify backend is running:
   - Open browser: http://localhost:5000/api/health
   - Should return: `{"status":"ok"}`

## Step 3: ML Service Setup

1. Navigate to ml-service directory:
   ```bash
   cd ml-service
   ```

2. Create Python virtual environment (recommended):
   ```bash
   python -m venv venv
   ```

3. Activate virtual environment:
   - Windows:
     ```powershell
     venv\Scripts\activate
     ```
   - macOS/Linux:
     ```bash
     source venv/bin/activate
     ```

4. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

5. Start the ML service:
   ```bash
   python app.py
   ```

6. Verify ML service is running:
   - Open browser: http://localhost:5001/health
   - Should return: `{"status":"ok"}`

   Note: The model will train automatically on first startup (takes a few seconds).

## Step 4: Frontend Setup

1. Navigate to frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Verify frontend is running:
   - Open browser: http://localhost:5173
   - Should see the login page

## Step 5: Connect Frontend to Backend

The frontend is pre-configured to connect to:
- Backend API: `http://localhost:5000/api`
- ML Service: Called indirectly through backend at `http://localhost:5001`

No additional configuration needed if running all services on default ports.

## Environment Variables Summary

### Backend (.env file in /backend)
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/tourplanner
JWT_SECRET=your-secret-key-change-in-production
```

### Frontend
No environment variables required. API base URL is hardcoded in `src/services/api.js`.

### ML Service
No environment variables required. Runs on port 5001 by default.

## Running All Services

You need **3 terminal windows**:

### Terminal 1 - MongoDB
```bash
# Windows
net start MongoDB

# macOS
brew services start mongodb-community

# Linux
sudo systemctl start mongod
```

### Terminal 2 - Backend
```bash
cd backend
npm install
npm start
```

### Terminal 3 - ML Service
```bash
cd ml-service
python -m venv venv
# Activate venv (see Step 3)
pip install -r requirements.txt
python app.py
```

### Terminal 4 - Frontend
```bash
cd frontend
npm install
npm run dev
```

## Common Errors & Fixes

### Error: MongoDB connection failed

**Symptoms**: Backend shows "MongoDB connection error"

**Solutions**:
1. Verify MongoDB is running:
   ```bash
   mongosh
   ```
2. Check MongoDB service status:
   - Windows: `services.msc` → MongoDB
   - macOS: `brew services list`
   - Linux: `sudo systemctl status mongod`
3. Verify connection string in backend `.env` file
4. Try restarting MongoDB service

### Error: Port already in use

**Symptoms**: "EADDRINUSE: address already in use"

**Solutions**:
1. Find process using the port:
   - Windows: `netstat -ano | findstr :5000`
   - macOS/Linux: `lsof -i :5000`
2. Kill the process or change port in configuration
3. For backend, change `PORT` in `.env`
4. For ML service, change port in `app.py` last line

### Error: Module not found (Node.js)

**Symptoms**: "Cannot find module 'xyz'"

**Solutions**:
1. Delete `node_modules` folder
2. Delete `package-lock.json`
3. Run `npm install` again

### Error: Module not found (Python)

**Symptoms**: "ModuleNotFoundError: No module named 'flask'"

**Solutions**:
1. Verify virtual environment is activated
2. Reinstall dependencies: `pip install -r requirements.txt`
3. Check Python version: `python --version` (should be 3.8+)

### Error: CORS errors in browser

**Symptoms**: "Access to XMLHttpRequest blocked by CORS policy"

**Solutions**:
1. Verify backend CORS is enabled (already configured)
2. Check backend is running on port 5000
3. Check frontend API base URL in `src/services/api.js`
4. Clear browser cache and reload

### Error: JWT token invalid

**Symptoms**: "Invalid token" or redirects to login

**Solutions**:
1. Clear browser localStorage:
   - Open DevTools (F12)
   - Application tab → Local Storage → Clear
2. Log in again
3. Verify `JWT_SECRET` in backend `.env` matches

### Error: ML service connection failed

**Symptoms**: Backend shows "ML service error" but still returns fallback budget

**Solutions**:
1. Verify ML service is running on port 5001
2. Check ML service logs for errors
3. Test ML service directly:
   ```bash
   curl -X POST http://localhost:5001/predict-budget \
     -H "Content-Type: application/json" \
     -d '{"destination":"Paris","duration":7,"season":"summer","accommodation":"hotel","transport":"flight","activities":["sightseeing"]}'
   ```
4. Backend has fallback logic, so app will still work

### Error: Frontend build fails

**Symptoms**: Vite build errors

**Solutions**:
1. Check Node.js version: `node --version` (should be 18+)
2. Clear cache: `rm -rf node_modules .vite`
3. Reinstall: `npm install`
4. Check for syntax errors in React components

## Verification Checklist

Before using the application, verify:

- [ ] MongoDB is running and accessible
- [ ] Backend server responds at http://localhost:5000/api/health
- [ ] ML service responds at http://localhost:5001/health
- [ ] Frontend loads at http://localhost:5173
- [ ] Can register a new user
- [ ] Can log in with registered user
- [ ] Can create a trip with preferences
- [ ] Budget recommendation page loads
- [ ] Itinerary page generates day-wise plan

## Testing the Application

1. **Register a new account**:
   - Go to http://localhost:5173
   - Click "Register"
   - Fill in name, email, password
   - Submit

2. **Create a trip**:
   - Click "New Trip"
   - Fill in destination, duration, budget, preferences
   - Submit

3. **View budget recommendation**:
   - Budget page should show total and category breakdown
   - Should display "~15% budget variance reduction"

4. **View itinerary**:
   - Click "View Itinerary"
   - Should show day-wise plan with costs

5. **View dashboard**:
   - Should show charts and trip list

## Production Considerations

For production deployment:

1. Change `JWT_SECRET` to a strong random string
2. Set `MONGODB_URI` to production database
3. Configure CORS to allow only your frontend domain
4. Use environment variables for all sensitive data
5. Enable HTTPS
6. Add rate limiting to API endpoints
7. Add input validation and sanitization
8. Set up proper error logging
9. Use process manager (PM2) for Node.js
10. Use Gunicorn for Python Flask in production

## Support

If you encounter issues not covered here:

1. Check all service logs for error messages
2. Verify all services are running on correct ports
3. Check MongoDB connection string
4. Verify all dependencies are installed
5. Check browser console for frontend errors
6. Check network tab for API call failures

