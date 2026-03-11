# 🎓 College Event Management System

A fully functional **College Event Management System** built with:
- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Backend**: C++ REST API (Crow Framework)
- **Database**: PostgreSQL

---

## 📁 Project Structure

```
college-event-management/
├── frontend/
│   ├── index.html          ← Main HTML page
│   ├── css/
│   │   └── style.css       ← Complete CSS styling
│   └── js/
│       ├── api.js          ← API client + Mock data
│       └── app.js          ← Application logic
├── backend/
│   ├── src/
│   │   └── main.cpp        ← C++ REST API server
│   └── CMakeLists.txt      ← Build configuration
├── database/
│   └── schema.sql          ← PostgreSQL schema + seed data
└── README.md               ← This file
```

---

## 🚀 Features

### For Students:
- 📋 Browse and search events by category/status
- 🎟 Register and cancel event registrations
- 📅 Track registered events in "My Events"
- ⭐ Submit feedback and ratings for attended events

### For Organizers:
- ➕ Create new events
- 👥 View list of registered students
- ✅ Mark attendance

### For Admins:
- 📊 Dashboard with analytics (total events, students, registrations)
- 🗂 Full event management (create, view, delete) with organizer-specific filtering
- 👥 View and manage all registrations
- 📤 Export registration data as CSV

---

## ⚙️ Setup Instructions

### Step 1: PostgreSQL Database

```bash
# Install PostgreSQL
sudo apt install postgresql postgresql-contrib

# Create database
sudo -u postgres psql
CREATE DATABASE college_events;
CREATE USER eventadmin WITH PASSWORD 'yourpassword';
GRANT ALL PRIVILEGES ON DATABASE college_events TO eventadmin;
\q

# Run schema
psql -U postgres -d college_events -f database/schema.sql
```

### Step 2: C++ Backend

#### Install Dependencies

```bash
# Ubuntu/Debian
sudo apt-get install libpq-dev libpqxx-dev libssl-dev cmake g++

# Install Crow (header-only)
git clone https://github.com/CrowCpp/Crow.git /usr/local/include/crow
# OR just copy crow.h to backend/include/

# Install nlohmann/json
sudo apt-get install nlohmann-json3-dev
```

#### Configure Database Connection

Edit `backend/src/main.cpp` line ~28:
```cpp
const string DB_CONNECTION = 
    "host=localhost "
    "port=5432 "
    "dbname=college_events "
    "user=postgres "        // your postgres user
    "password=yourpassword"; // your postgres password
```

#### Build and Run

```bash
cd backend
cmake -B build
cmake --build build

# Run the server
./build/college_event_server
```

Server starts at: `http://localhost:8080`

### Step 3: Frontend

Simply open `frontend/index.html` in a browser!

> **Note**: The frontend has built-in mock data, so it works even without the C++ backend running. Perfect for demonstration!

---

## 🔐 Demo Credentials

| Role       | Username     | Password      |
|------------|--------------|---------------|
| Admin      | `admin`      | `admin123`    |
| Organizer  | `prof_sharma`| `organizer123`|
| Student    | `rahul_cs`   | `student123`  |

---

## 🛠 API Endpoints

| Method | Endpoint                          | Description              |
|--------|-----------------------------------|--------------------------|
| POST   | `/api/auth/login`                | User login (verifies password against stored hash). Supports offline mock fallback.
| POST   | `/api/auth/register`             | Student registration (stores hashed password, validates uniqueness). Client falls back to mock mode if backend unreachable.
| POST   | `/api/auth/logout`               | Logout                   |
| GET    | `/api/events`                    | Get all events (filters) |
| GET    | `/api/events/:id`                | Get event by ID          |
| POST   | `/api/events`                    | Create event (admin/organizer). Returns `event_id`, requires authentication; organizers see only their own events in panel. |
| PUT    | `/api/events/:id`                | Update event             |
| DELETE | `/api/events/:id`                | Delete event (admin)     |
| POST   | `/api/registrations`             | Register for event       |
| GET    | `/api/registrations/my`          | Get my registrations     |
| DELETE | `/api/registrations/:eventId`    | Cancel registration      |
| POST   | `/api/feedback`                  | Submit feedback          |
| GET    | `/api/admin/stats`               | Admin dashboard stats    |
| GET    | `/api/admin/registrations/:id`   | Get event registrations  |
| PUT    | `/api/admin/attendance`          | Mark attendance          |
| GET    | `/api/categories`                | Get all categories       |
| GET    | `/api/venues`                    | Get all venues           |

---

## 🗄️ Database Schema

### Tables:
- **students** – Student accounts and profiles
- **organizers** – Faculty/organizer accounts
- **admins** – Admin accounts
- **events** – Event details
- **categories** – Event categories (Technical, Cultural, Sports, etc.)
- **venues** – Campus venues
- **registrations** – Student event registrations
- **feedback** – Event ratings and comments
- **event_organizers** – Many-to-many: events ↔ organizers

### Features:
- Triggers for auto-updating participant count
- Triggers for auto-updating timestamps
- Indexes for performance optimization
- Foreign key constraints with cascade rules

---

## 💡 How Mock Data Works

The `frontend/js/api.js` file contains two layers:
1. **Real API calls** to the C++ backend (primary)
2. **Mock data fallback** (when backend is not running)

This means the frontend works standalone for demos!

---

## 🎨 Design Features

- Dark academic theme with purple accent colors
- Responsive design (mobile, tablet, desktop)
- Smooth animations and transitions
- Grid-based event cards
- Interactive modals
- Toast notifications
- Star rating system
- Loading states and empty states

---

## 📚 Technologies Used

| Layer    | Technology         | Purpose                      |
|----------|--------------------|------------------------------|
| Frontend | HTML5              | Structure                    |
| Frontend | CSS3               | Styling, animations          |
| Frontend | JavaScript ES6+    | Interactivity, API calls     |
| Backend  | C++17              | REST API server              |
| Backend  | Crow Framework     | HTTP routing                 |
| Backend  | libpqxx            | PostgreSQL C++ client        |
| Backend  | nlohmann/json      | JSON parsing/serialization   |
| Database | PostgreSQL 14+     | Data persistence             |

---

## 👨‍💻 Built By

College Project – Computer Science  
College Event Management System v1.0

---

*Note: In production, use JWT tokens, bcrypt password hashing, and HTTPS.*
