# EventHub Backend Setup Guide

## Overview
The backend is a C++ REST API built with:
- **Crow Framework** (HTTP framework)
- **PostgreSQL** (Database)
- **libpqxx** (PostgreSQL C++ client)
- **nlohmann/json** (JSON library)

## Prerequisites

### 1. **PostgreSQL Database**
Download and install PostgreSQL from: https://www.postgresql.org/download/

**Default Setup:**
- Host: `localhost`
- Port: `5432`
- User: `postgres`
- Password: Set your own (update in `main.cpp` line 49)

### 2. **Required Libraries**
You need to install:
- **libpqxx** (PostgreSQL C++ client)
- **OpenSSL** (for cryptography)
- **CMake** (for building)

#### On Windows (MinGW/MSVC):
```bash
# Using vcpkg (recommended)
vcpkg install pqxx:x64-windows
vcpkg install openssl:x64-windows

# Or download binaries
```

#### On Linux (Ubuntu/Debian):
```bash
sudo apt-get install libpqxx-dev libpq-dev libssl-dev cmake build-essential
```

#### On macOS:
```bash
brew install libpqxx openssl cmake
```

## Setup Steps

### **Step 1: Create PostgreSQL Database**

```sql
-- Connect to PostgreSQL as admin
psql -U postgres

-- Create database and schema
CREATE DATABASE college_events;
\c college_events

-- Run schema.sql
\i schema.sql
```

Or use GUI (pgAdmin):
1. Right-click "Databases" → Create → Database → Name: `college_events`
2. Right-click on `college_events` → Query Tool
3. Copy-paste contents of `schema.sql` and execute

### **Step 2: Update Database Credentials (if needed)**

Edit `main.cpp` line 44-49:
```cpp
const string DB_CONNECTION = 
    "host=localhost "
    "port=5432 "
    "dbname=college_events "
    "user=postgres "
    "password=Harshit@postgre";  // Change this to your password
```

### **Step 3: Build the Backend**

**Windows (with CMake):**
```bash
cd C:\Users\harsh\Desktop\EventHub
cmake -B build -G "Unix Makefiles"
cmake --build build --config Release
```

**Linux/macOS:**
```bash
cd ~/Desktop/EventHub
cmake -B build
cmake --build build --config Release
```

**Alternative (Direct g++ compilation):**
```bash
g++ -std=c++17 -O2 -o server src/main.cpp \
    -lpqxx -lpq -lssl -lcrypto -lpthread \
    -I./crow/include
```

### **Step 4: Run the Backend**

**Windows:**
```bash
.\build\Release\college_event_server.exe
# or
.\build\college_event_server.exe
```

**Linux/macOS:**
```bash
./build/college_event_server
```

### **Expected Output:**
```
=========================================
 College Event Management System v1.0    
 C++ REST API Backend                    
=========================================
[OK] PostgreSQL connection successful
[OK] All routes configured. Server ready!
     Frontend: Open index.html in browser
[OK] Server starting on http://localhost:8080
=========================================
```

## Testing the Backend

### Health Check:
```bash
curl http://localhost:8080/api/health
```

Expected Response:
```json
{
  "success": true,
  "message": "College Event Management API is running",
  "version": "1.0.0"
}
```

### Login Test:
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123","role":"admin"}'
```

## API Endpoints

### **Authentication**
- `POST /api/auth/login` - Login user
- `POST /api/auth/register` - Register student
- `POST /api/auth/logout` - Logout user

### **Events**
- `GET /api/events` - Get all events
- `GET /api/events/:id` - Get single event
- `POST /api/events` - Create event (admin/organizer)
- `PUT /api/events/:id` - Update event
- `DELETE /api/events/:id` - Delete event

### **Registrations**
- `POST /api/registrations` - Register for event
- `GET /api/registrations/my` - Get my registrations
- `DELETE /api/registrations/:eventId` - Cancel registration

### **Admin**
- `GET /api/admin/stats` - Get admin statistics
- `GET /api/admin/registrations/:eventId` - Get event registrations
- `PUT /api/admin/attendance` - Mark attendance
- `POST /api/certificates/issue` - Issue certificate
- `GET /api/certificates/:id` - Get certificate

### **Other**
- `GET /api/categories` - Get categories
- `GET /api/venues` - Get venues
- `POST /api/feedback` - Submit feedback

## Frontend Usage

### **Option 1: Open locally**
```bash
# Simply open index.html in a web browser
# File path: C:\Users\harsh\Desktop\EventHub\index.html
```

### **Option 2: Use simple HTTP server**
```bash
# Python 3
python -m http.server 3000

# Python 2
python -m SimpleHTTPServer 3000

# Node.js (if installed)
npx http-server
```

Then visit: `http://localhost:3000`

## Demo Credentials

After login, use these test accounts:

**Admin:**
- Username: `admin`
- Password: `admin123`
- Role: Admin

**Organizer:**
- Username: `prof_sharma`
- Password: `organizer123`
- Role: Organizer

**Student:**
- Username: `rahul_cs`
- Password: `student123`
- Role: Student

## Troubleshooting

### **Database Connection Failed**
- Check PostgreSQL is running
- Verify credentials in `main.cpp` line 44-49
- Ensure database `college_events` exists
- Run `schema.sql` to create tables

### **CMake Build Error**
- Install CMake: `choco install cmake` (Windows) or `brew install cmake` (macOS)
- Clear build folder: `rm -rf build`
- Reconfigure: `cmake -B build`

### **libpqxx not found**
- Install libpqxx development package
- Add to CMake: `-DLIBPQXX_FOLDER=/path/to/libpqxx`

### **Port 8080 already in use**
- Change port in `main.cpp` line 1015:
  ```cpp
  .port(8081)  // Change from 8080 to 8081
  ```
- Also update `api.js` line 8:
  ```javascript
  const API_BASE = 'http://localhost:8081/api';
  ```

### **CORS Issues**
- Backend has CORS enabled
- Frontend bypasses it with mock data if needed
- Check browser console for specific errors

## Deployment

### Local Development:
```bash
# Terminal 1: Backend server
./build/college_event_server

# Terminal 2: Stay in EventHub directory and open index.html
start index.html
```

### Production Build:
```bash
cmake -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build --config Release
./build/college_event_server
```

## File Structure

```
EventHub/
├── src/
│   └── main.cpp              # Backend API
├── crow/                     # Crow framework library
├── build/                    # Build output
├── index.html                # Frontend UI
├── app.js                    # Frontend logic
├── api.js                    # API client
├── style.css                 # Styles
├── schema.sql                # Database schema
├── CMakeLists.txt            # Build configuration
└── README.md                 # Project docs
```

## Additional Features Implemented

✅ User authentication (3 roles: admin, organizer, student)
✅ Event creation, updating, deletion
✅ Event registration and cancellation
✅ Attendance marking (admin)
✅ Certificate generation and issuance
✅ Event feedback/ratings
✅ Admin dashboard with statistics
✅ Category and venue management
✅ CORS support for frontend

## Next Steps

1. ✅ Set up PostgreSQL database
2. ✅ Build backend with CMake
3. ✅ Run backend server on port 8080
4. ✅ Open frontend (index.html) in browser
5. ✅ Test with demo credentials
6. ✅ Create events and register students

---

**Need Help?** Check error messages in browser console (F12) or server logs.
