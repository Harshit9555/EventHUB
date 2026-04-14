# 🚀 EventHub - Quick Start Guide

## What is EventHub?
A **College Event Management System** - complete platform for discovering, registering, and managing college events with admin dashboard and certificate generation.

---

## ⚡ Quick Start (5 minutes)

### **Option 1: Frontend Only (No Backend)**
The frontend works offline with mock data!

1. Simply **double-click** `index.html`
2. Use demo credentials to login:
   - Admin: `admin` / `admin123`
   - Organizer: `prof_sharma` / `organizer123`
   - Student: `rahul_cs` / `student123`

**Limitations:** Changes are not saved to a database

---

### **Option 2: Full Stack (Frontend + Backend)**

#### **Prerequisites:**
- ✅ PostgreSQL installed and running
- ✅ CMake installed
- ✅ C++ compiler (MSVC, GCC, or Clang)
- ✅ libpqxx library installed

#### **Steps:**

**1. Setup Database:**
```bash
# Open PostgreSQL CLI or pgAdmin
# Create database and import schema

psql -U postgres
CREATE DATABASE college_events;
\c college_events
\i schema.sql   # Run schema file
```

**2. Update Database Credentials** (if needed)
Edit `main.cpp` line 49 to match your PostgreSQL password

**3. Build Backend:**
```bash
cd EventHub
cmake -B build
cmake --build build --config Release
```

**4. Run Backend:**
```bash
# Windows
.\build\Release\college_event_server.exe

# Linux/macOS
./build/college_event_server
```

**5. Start Frontend:**
```bash
# Option A: Double-click index.html
# Option B: Use Python to serve
python -m http.server 3000
# Visit: http://localhost:3000
```

**6. Backend is ready when you see:**
```
[OK] PostgreSQL connection successful
[OK] Server starting on http://localhost:8080
```

---

## 📋 Features

✅ **Student Features:**
- Discover and filter events by category
- Register/cancel for events
- View my registrations and certificates
- Submit event feedback and ratings

✅ **Organizer Features:**
- Create and manage own events
- View student registrations
- Mark attendance
- Issue certificates

✅ **Admin Features:**
- Full event management system
- View all student registrations (all events)
- Mark attendance and issue certificates
- View comprehensive statistics & analytics

✅ **System Features:**
- JWT-less token authentication
- Role-based access control
- Automatic certificate generation
- Event feedback system
- Participant tracking
- CORS enabled for frontend

---

## 🔐 Demo Accounts

### Admin
```
Username: admin
Password: admin123
Role: Admin
```

### Organizer  
```
Username: prof_sharma
Password: organizer123
Role: Organizer
```

### Student
```
Username: rahul_cs
Password: student123
Role: Student
```

---

## 📁 Project Structure

```
EventHub/
├── index.html                   # Frontend UI
├── app.js                       # Frontend app logic (1159 lines)
├── api.js                       # API client with mock fallback
├── style.css                    # Styling
│
├── src/main.cpp                 # Backend C++ API (90+ endpoints)
├── crow/                        # Crow framework headers
├── build/                       # Compiled backend executable
│
├── schema.sql                   # PostgreSQL database schema
├── CMakeLists.txt               # Build configuration
│
├── BACKEND_SETUP.md             # Detailed backend setup guide
└── README.md                    # Original project README
```

---

## 🔌 API Endpoints (Backend)

### Health Check
```
GET http://localhost:8080/api/health
```

### Authentication
```
POST /api/auth/login
POST /api/auth/register
POST /api/auth/logout
```

### Events
```
GET    /api/events                 # Get all events
GET    /api/events/:id             # Get single event
POST   /api/events                 # Create event (admin/organizer)
PUT    /api/events/:id             # Update event
DELETE /api/events/:id             # Delete event
```

### Registrations
```
POST   /api/registrations          # Register for event
GET    /api/registrations/my       # Get my registrations
DELETE /api/registrations/:eventId # Cancel registration
```

### Admin
```
GET /api/admin/stats               # Get statistics
GET /api/admin/registrations/:id   # Get event registrations
PUT /api/admin/attendance          # Mark attendance
```

### Certificates
```
POST /api/certificates/issue       # Issue certificate
GET  /api/certificates/:id         # Get certificate
```

### Other
```
GET /api/categories                # Get event categories
GET /api/venues                    # Get venues
POST /api/feedback                 # Submit feedback
```

---

## 🛠️ Troubleshooting

### **Frontend opens but shows "Loading"**
- Backend is not running
- Use demo credentials - it will use mock data automatically

### **Backend won't start - "Database connection failed"**
1. Check PostgreSQL is running
2. Verify credentials in `main.cpp` line 49
3. Verify database `college_events` exists
4. Check schema.sql was imported

### **CMake not found**
```bash
# Windows
choco install cmake

# macOS
brew install cmake

# Linux
sudo apt-get install cmake
```

### **"libpqxx not found"**
```bash
# Windows (vcpkg)
vcpkg install pqxx:x64-windows

# macOS
brew install libpqxx

# Linux
sudo apt-get install libpqxx-dev
```

### **Port 8080 already in use**
Change port in `main.cpp` line 1015:
```cpp
.port(8081)  // Change port
```
Also update `api.js` line 8:
```javascript
const API_BASE = 'http://localhost:8081/api';
```

---

## 📊 What Works

### With Backend (Full Stack):
- ✅ All data persists in database
- ✅ Real authentication
- ✅ Multiple users can interact
- ✅ Admin can manage all events
- ✅ Organizers manage their events
- ✅ Students register and get certificates
- ✅ Real-time participant counts
- ✅ Feedback ratings stored

### With Mock Data (Frontend Only):
- ✅ Browse demo events
- ✅ See UI in action
- ✅ Test registration flow
- ✅ View mock data changes (session only)
- ❌ Data not persisted
- ❌ No real authentication
- ❌ Limited to demo accounts

---

## 🎯 Next Steps

1. **Quick Test (No Backend):**
   - Open `index.html`
   - Explore as student, organizer, admin

2. **Run Full Stack (With Backend):**
   - Follow "Option 2" above
   - Set up PostgreSQL
   - Build and run backend
   - Test with real database

3. **Customize:**
   - Edit categories, venues in `schema.sql`
   - Add more demo data
   - Modify event validation rules
   - Customize styling in `style.css`

---

## 📞 Support

### Check These Files for Help:
- `BACKEND_SETUP.md` - Detailed backend setup
- `README.md` - Original project documentation  
- Browser Console (F12) - Frontend errors
- Server logs - Backend errors

### Common Issues:
- Reset database: Re-run `schema.sql`
- Clear browser cache: Ctrl+F5
- Restart backend: Ctrl+C then re-run
- Verify connectivity: `curl http://localhost:8080/api/health`

---

## 🎨 UI Features

**Modern Dark Theme:**
- Gradient backgrounds
- Smooth animations
- Mobile responsive
- Card-based layouts
- Modal dialogs
- Toast notifications
- Loading spinners
- Data tables

**Pages:**
- Home (Hero + Categories + Featured Events)
- Events (Browse + Filter by category/status)
- My Events (Registered, Attended, Certificates)
- Admin Dashboard (Stats + Event Management)
- Organizer Panel (Manage own events)

---

## 📝 Database Schema Highlights

**Tables:**
- `students` - Student accounts
- `organizers` - Event organizer accounts
- `admins` - System admin accounts
- `events` - Event information
- `registrations` - Student-event registrations
- `feedback` - Event reviews/ratings
- `categories` - Event categories
- `venues` - Campus venues

**Triggers:**
- Auto-update participant count
- Auto-update event timestamps

**Indexes:**
- Fast event queries
- Indexed student lookups
- Efficient registrations

---

## 🎓 Technology Stack

**Frontend:**
- HTML5, CSS3, Vanilla JavaScript
- Font Awesome icons
- Google Fonts
- html2pdf for certificates

**Backend:**
- C++17
- Crow Framework (HTTP)
- PostgreSQL (Database)
- libpqxx (DB Client)
- nlohmann/json (JSON)
- OpenSSL (Cryptography)

**Build:**
- CMake 3.16+
- C++ Compiler (GCC/MSVC/Clang)

---

## 📜 License & Notes

**Project Type:** College Project
**Built For:** Event Management
**Year:** 2025

---

**Ready to go! Choose Option 1 or 2 above to get started.** 🚀
