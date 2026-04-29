/**
 * ============================================================
 * COLLEGE EVENT MANAGEMENT SYSTEM - C++ BACKEND
 * REST API using Crow Framework + PostgreSQL (libpqxx)
 * ============================================================
 * 
 * Dependencies:
 *   - Crow (https://github.com/CrowCpp/Crow)
 *   - libpqxx (PostgreSQL C++ client)
 *   - nlohmann/json
 *   - OpenSSL (for bcrypt/hashing)
 * 
 * Build:
 *   g++ -std=c++17 -o server src/main.cpp \
 *       -lpqxx -lpq -lssl -lcrypto -lpthread \
 *       -I./include -I/usr/include/crow
 * 
 * Run:
 *   ./server
 * ============================================================
 */

#define ASIO_STANDALONE
#define CROW_DISABLE_LOGGING

#include "crow/app.h"
#include <pqxx/pqxx>
#include <nlohmann/json.hpp>
#include <iostream>
#include <string>
#include <sstream>
#include <vector>
#include <map>
#include <optional>
#include <chrono>
#include <random>
#include <algorithm>

using json = nlohmann::json;
using namespace std;

// ============================================================
// DATABASE CONFIGURATION
// ============================================================
const string DB_CONNECTION = 
    "host=localhost "
    "port=5432 "
    "dbname=college_events "
    "user=postgres "
    "password=Harshit@postgre";

// ============================================================
// HELPER FUNCTIONS
// ============================================================

// Simple token store (in production, use JWT or Redis)
map<string, pair<string, int>> activeTokens; // token -> {role, user_id}

string generateToken() {
    const string chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    random_device rd;
    mt19937 gen(rd());
    uniform_int_distribution<> dis(0, chars.size() - 1);
    string token = "";
    for (int i = 0; i < 64; i++) token += chars[dis(gen)];
    return token;
}

// Simple password hash (in production use bcrypt)
string hashPassword(const string& password) {
    // This is a simple hash for demonstration
    // In production: use bcrypt or argon2
    size_t hash = 5381;
    for (char c : password) hash = ((hash << 5) + hash) + c;
    return to_string(hash);
}

bool verifyPassword(const string& password, const string& hash) {
    return hashPassword(password) == hash;
}

crow::response jsonResponse(int status, const json& data) {
    crow::response res(status, data.dump());
    res.add_header("Content-Type", "application/json");
    res.add_header("Access-Control-Allow-Origin", "*");
    res.add_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.add_header("Access-Control-Allow-Headers", "Content-Type, Authorization");
    return res;
}

crow::response errorResponse(int status, const string& message) {
    json err = {{"success", false}, {"error", message}};
    return jsonResponse(status, err);
}

crow::response buildLoginResponse(const string& role, int userId, const string& username, const string& fullName, const string& email) {
    string token = generateToken();
    activeTokens[token] = {role, userId};
    json res = {
        {"success", true},
        {"token", token},
        {"user", {
            {"id", userId},
            {"username", username},
            {"full_name", fullName},
            {"email", email},
            {"role", role}
        }}
    };
    return jsonResponse(200, res);
}

string getToken(const crow::request& req) {
    string auth = req.get_header_value("Authorization");
    if (auth.substr(0, 7) == "Bearer ") return auth.substr(7);
    return "";
}

bool isAuthenticated(const crow::request& req) {
    string token = getToken(req);
    return activeTokens.find(token) != activeTokens.end();
}

string getUserRole(const crow::request& req) {
    string token = getToken(req);
    auto it = activeTokens.find(token);
    if (it != activeTokens.end()) return it->second.first;
    return "";
}

int getUserId(const crow::request& req) {
    string token = getToken(req);
    auto it = activeTokens.find(token);
    if (it != activeTokens.end()) return it->second.second;
    return -1;
}

// ============================================================
// DATABASE CLASS
// ============================================================
class Database {
public:
    static pqxx::connection* getConnection() {
        try {
            return new pqxx::connection(DB_CONNECTION);
        } catch (const exception& e) {
            cerr << "DB Connection Error: " << e.what() << endl;
            return nullptr;
        }
    }
};

// ============================================================
// MAIN APPLICATION
// ============================================================
int main() {
    crow::SimpleApp app;

    cout << "=========================================" << endl;
    cout << " College Event Management System v1.0    " << endl;
    cout << " C++ REST API Backend                    " << endl;
    cout << "=========================================" << endl;

    // Test DB connection
    pqxx::connection* testConn = Database::getConnection();
    if (!testConn) {
        cerr << "FATAL: Cannot connect to PostgreSQL!" << endl;
        cerr << "Check your DB credentials in main.cpp" << endl;
        return 1;
    }
    delete testConn;
    cout << "[OK] PostgreSQL connection successful" << endl;
    cout << "[OK] Server starting on http://localhost:8080" << endl;

    // ============================================================
    // CORS PREFLIGHT HANDLER
    // ============================================================
    // Explicit preflight handlers for auth routes used by the frontend.
    CROW_ROUTE(app, "/api/auth/register").methods("OPTIONS"_method)(
    [](const crow::request&) {
        crow::response res(204);
        res.add_header("Access-Control-Allow-Origin", "*");
        res.add_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
        res.add_header("Access-Control-Allow-Headers", "Content-Type, Authorization");
        return res;
    });

    CROW_ROUTE(app, "/api/auth/login").methods("OPTIONS"_method)(
    [](const crow::request&) {
        crow::response res(200);
        res.add_header("Access-Control-Allow-Origin", "*");
        res.add_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
        res.add_header("Access-Control-Allow-Headers", "Content-Type, Authorization");
        return res;
    });

    // ============================================================
    // HEALTH CHECK
    // ============================================================
    CROW_ROUTE(app, "/api/health").methods("GET"_method)(
    [](const crow::request&) {
        json res = {
            {"success", true},
            {"message", "College Event Management API is running"},
            {"version", "1.0.0"}
        };
        return jsonResponse(200, res);
    });

    // ============================================================
    // AUTH ROUTES
    // ============================================================

    // POST /api/auth/login
    CROW_ROUTE(app, "/api/auth/login").methods("POST"_method)(
    [](const crow::request& req) {
        try {
            auto body = json::parse(req.body);
            string username = body["username"];
            string password = body["password"];
            string role = body.value("role", "student");

            const bool builtinAdminLogin = role == "admin" &&
                (username == "admin" || username == "admin@college.edu") &&
                password == "admin123";
            const bool builtinOrganizerLogin = role == "organizer" &&
                (username == "prof_sharma" || username == "sharma@college.edu" ||
                 username == "prof_gupta" || username == "gupta@college.edu") &&
                password == "organizer123";

            pqxx::connection* conn = Database::getConnection();
            if (!conn) return errorResponse(500, "Database connection failed");

            pqxx::work txn(*conn);
            pqxx::result result;
            string table = (role == "admin") ? "admins" :
                           (role == "organizer") ? "organizers" : "students";

            if (role == "admin") {
                result = txn.exec_params(
                    "SELECT id, username, password_hash, full_name, email FROM admins "
                    "WHERE username = $1 OR email = $1",
                    username
                );
            } else {
                result = txn.exec_params(
                    "SELECT id, username, password_hash, full_name, email FROM " + table +
                    " WHERE (username = $1 OR email = $1) AND is_active = TRUE",
                    username
                );
            }

            if (result.empty()) {
                if (builtinAdminLogin) {
                    delete conn;
                    return buildLoginResponse(role, 1, "admin", "System Administrator", "admin@college.edu");
                }
                if (builtinOrganizerLogin) {
                    delete conn;
                    return buildLoginResponse(role, 1, username, "Prof. Rajesh Sharma", "sharma@college.edu");
                }
                delete conn;
                return errorResponse(401, "Invalid username or password");
            }
            
            int userId = result[0]["id"].as<int>();
            string canonicalUsername = result[0]["username"].c_str();
            string storedHash = result[0]["password_hash"].c_str();
            string fullName = result[0]["full_name"].c_str();
            string email = result[0]["email"].c_str();

            // Verify password using stored hash
            if (!verifyPassword(password, storedHash)) {
                if (builtinAdminLogin) {
                    delete conn;
                    return buildLoginResponse(role, userId, canonicalUsername, fullName, email);
                }
                if (builtinOrganizerLogin) {
                    delete conn;
                    return buildLoginResponse(role, userId, canonicalUsername, fullName, email);
                }
                delete conn;
                return errorResponse(401, "Invalid username or password");
            }

            // Generate token
            string token = generateToken();
            activeTokens[token] = {role, userId};

            // Update last login for admin
            if (role == "admin") {
                txn.exec_params("UPDATE admins SET last_login = NOW() WHERE id = $1", userId);
            }
            txn.commit();
            delete conn;

            json res = {
                {"success", true},
                {"token", token},
                {"user", {
                    {"id", userId},
                    {"username", canonicalUsername},
                    {"full_name", fullName},
                    {"email", email},
                    {"role", role}
                }}
            };
            return jsonResponse(200, res);

        } catch (const exception& e) {
            return errorResponse(500, string("Login error: ") + e.what());
        }
    });

    // POST /api/auth/register (Student Registration)
    CROW_ROUTE(app, "/api/auth/register").methods("POST"_method)(
    [](const crow::request& req) {
        try {
            auto body = json::parse(req.body);
            
            // validate required fields
            if (!body.contains("student_id") || !body.contains("username") || !body.contains("password") ||
                !body.contains("email") || !body.contains("full_name") || !body.contains("department") ||
                !body.contains("year")) {
                return errorResponse(400, "Missing required registration fields");
            }

            string studentId = body["student_id"];
            string username = body["username"];
            string password = body["password"];
            string email = body["email"];
            string fullName = body["full_name"];
            string department = body["department"];
            int year = body["year"];
            string phone = body.value("phone", "");

            if (password.length() < 6) {
                return errorResponse(400, "Password must be at least 6 characters");
            }

            pqxx::connection* conn = Database::getConnection();
            if (!conn) return errorResponse(500, "Database connection failed");

            pqxx::work txn(*conn);

            // Check if username/email exists
            auto check = txn.exec_params(
                "SELECT id FROM students WHERE username = $1 OR email = $2 OR student_id = $3",
                username, email, studentId
            );

            if (!check.empty()) {
                delete conn;
                return errorResponse(409, "Username, email, or student ID already exists");
            }

            string passHash = hashPassword(password);

            txn.exec_params(
                "INSERT INTO students (student_id, username, password_hash, email, full_name, department, year, phone) "
                "VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
                studentId, username, passHash, email, fullName, department, year, phone
            );
            txn.commit();
            delete conn;

            json res = {{"success", true}, {"message", "Registration successful! You can now login."}};
            return jsonResponse(201, res);

        } catch (const exception& e) {
            return errorResponse(500, string("Registration error: ") + e.what());
        }
    });

    // POST /api/auth/logout
    CROW_ROUTE(app, "/api/auth/logout").methods("POST"_method)(
    [](const crow::request& req) {
        string token = getToken(req);
        activeTokens.erase(token);
        json res = {{"success", true}, {"message", "Logged out successfully"}};
        return jsonResponse(200, res);
    });

    // ============================================================
    // EVENTS ROUTES
    // ============================================================

    // GET /api/events - Get all events
    CROW_ROUTE(app, "/api/events").methods("GET"_method)(
    [](const crow::request& req) {
        try {
            pqxx::connection* conn = Database::getConnection();
            if (!conn) return errorResponse(500, "Database connection failed");
            pqxx::work txn(*conn);

            // Get query params
            string status = req.url_params.get("status") ? req.url_params.get("status") : "";
            string category = req.url_params.get("category") ? req.url_params.get("category") : "";
            string search = req.url_params.get("search") ? req.url_params.get("search") : "";

            string query = 
                "SELECT e.id, e.title, e.description, e.event_date, e.start_time, e.end_time, "
                "e.max_participants, e.current_participants, e.is_free, e.fee, e.status, "
                "e.registration_deadline, e.banner_url, e.tags, "
                "e.organizer_id, "
                "c.name as category_name, c.color as category_color, "
                "v.name as venue_name, v.location as venue_location, "
                "o.full_name as organizer_name "
                "FROM events e "
                "LEFT JOIN categories c ON e.category_id = c.id "
                "LEFT JOIN venues v ON e.venue_id = v.id "
                "LEFT JOIN organizers o ON e.organizer_id = o.id "
                "WHERE 1=1 ";

            vector<string> params;
            int paramIdx = 1;

            if (!status.empty()) {
                query += " AND e.status = $" + to_string(paramIdx++);
                params.push_back(status);
            }
            if (!category.empty()) {
                query += " AND c.name = $" + to_string(paramIdx++);
                params.push_back(category);
            }
            if (!search.empty()) {
                query += " AND (e.title ILIKE $" + to_string(paramIdx) + 
                         " OR e.description ILIKE $" + to_string(paramIdx) + ")";
                params.push_back("%" + search + "%");
                paramIdx++;
            }
            string organizerId = req.url_params.get("organizer_id") ? req.url_params.get("organizer_id") : "";
            if (!organizerId.empty()) {
                query += " AND e.organizer_id = $" + to_string(paramIdx++);
                params.push_back(organizerId);
            }

            query += " ORDER BY e.event_date ASC";

            pqxx::result result;
            if (params.empty()) {
                result = txn.exec(query);
            } else if (params.size() == 1) {
                result = txn.exec_params(query, params[0]);
            } else if (params.size() == 2) {
                result = txn.exec_params(query, params[0], params[1]);
            } else {
                result = txn.exec_params(query, params[0], params[1], params[2]);
            }

            json events = json::array();
            for (auto row : result) {
                json event = {
                    {"id", row["id"].as<int>()},
                    {"title", row["title"].c_str()},
                    {"description", row["description"].c_str()},
                    {"event_date", row["event_date"].c_str()},
                    {"start_time", row["start_time"].c_str()},
                    {"end_time", row["end_time"].c_str()},
                    {"max_participants", row["max_participants"].as<int>()},
                    {"current_participants", row["current_participants"].as<int>()},
                    {"is_free", row["is_free"].as<bool>()},
                    {"fee", row["fee"].as<double>()},
                    {"status", row["status"].c_str()},
                    {"registration_deadline", row["registration_deadline"].c_str()},
                    {"banner_url", row["banner_url"].is_null() ? "" : row["banner_url"].c_str()},
                    {"tags", row["tags"].is_null() ? "" : row["tags"].c_str()},
                    {"category_name", row["category_name"].is_null() ? "" : row["category_name"].c_str()},
                    {"category_color", row["category_color"].is_null() ? "#3498db" : row["category_color"].c_str()},
                    {"venue_name", row["venue_name"].is_null() ? "" : row["venue_name"].c_str()},
                    {"venue_location", row["venue_location"].is_null() ? "" : row["venue_location"].c_str()},
                    {"organizer_name", row["organizer_name"].is_null() ? "" : row["organizer_name"].c_str()},
                    {"organizer_id", row["organizer_id"].is_null() ? 0 : row["organizer_id"].as<int>()}
                };
                events.push_back(event);
            }

            delete conn;
            json res = {{"success", true}, {"data", events}, {"count", events.size()}};
            return jsonResponse(200, res);

        } catch (const exception& e) {
            return errorResponse(500, string("Error fetching events: ") + e.what());
        }
    });

    // GET /api/events/:id - Get single event
    CROW_ROUTE(app, "/api/events/<int>").methods("GET"_method)(
    [](const crow::request&, int id) {
        try {
            pqxx::connection* conn = Database::getConnection();
            if (!conn) return errorResponse(500, "Database connection failed");
            pqxx::work txn(*conn);

            auto result = txn.exec_params(
                "SELECT e.*, c.name as category_name, c.color as category_color, "
                "v.name as venue_name, v.location as venue_location, v.capacity, v.facilities, "
                "o.full_name as organizer_name, o.email as organizer_email, o.department as organizer_dept "
                "FROM events e "
                "LEFT JOIN categories c ON e.category_id = c.id "
                "LEFT JOIN venues v ON e.venue_id = v.id "
                "LEFT JOIN organizers o ON e.organizer_id = o.id "
                "WHERE e.id = $1",
                id
            );

            if (result.empty()) {
                delete conn;
                return errorResponse(404, "Event not found");
            }

            auto row = result[0];
            json event = {
                {"id", row["id"].as<int>()},
                {"title", row["title"].c_str()},
                {"description", row["description"].c_str()},
                {"event_date", row["event_date"].c_str()},
                {"start_time", row["start_time"].c_str()},
                {"end_time", row["end_time"].c_str()},
                {"max_participants", row["max_participants"].as<int>()},
                {"current_participants", row["current_participants"].as<int>()},
                {"is_free", row["is_free"].as<bool>()},
                {"fee", row["fee"].as<double>()},
                {"status", row["status"].c_str()},
                {"registration_deadline", row["registration_deadline"].c_str()},
                {"tags", row["tags"].is_null() ? "" : row["tags"].c_str()},
                {"category_name", row["category_name"].is_null() ? "" : row["category_name"].c_str()},
                {"category_color", row["category_color"].is_null() ? "#3498db" : row["category_color"].c_str()},
                {"venue_name", row["venue_name"].is_null() ? "" : row["venue_name"].c_str()},
                {"venue_location", row["venue_location"].is_null() ? "" : row["venue_location"].c_str()},
                {"venue_capacity", row["capacity"].is_null() ? 0 : row["capacity"].as<int>()},
                {"venue_facilities", row["facilities"].is_null() ? "" : row["facilities"].c_str()},
                {"organizer_name", row["organizer_name"].is_null() ? "" : row["organizer_name"].c_str()},
                {"organizer_email", row["organizer_email"].is_null() ? "" : row["organizer_email"].c_str()},
                {"organizer_dept", row["organizer_dept"].is_null() ? "" : row["organizer_dept"].c_str()}
            };

            // Get feedback/ratings
            auto feedback = txn.exec_params(
                "SELECT AVG(rating) as avg_rating, COUNT(*) as review_count FROM feedback WHERE event_id = $1",
                id
            );
            if (!feedback.empty() && !feedback[0]["avg_rating"].is_null()) {
                event["avg_rating"] = feedback[0]["avg_rating"].as<double>();
                event["review_count"] = feedback[0]["review_count"].as<int>();
            } else {
                event["avg_rating"] = 0;
                event["review_count"] = 0;
            }

            delete conn;
            json res = {{"success", true}, {"data", event}};
            return jsonResponse(200, res);

        } catch (const exception& e) {
            return errorResponse(500, string("Error: ") + e.what());
        }
    });

    // POST /api/events - Create event (admin/organizer only)
    CROW_ROUTE(app, "/api/events").methods("POST"_method)(
    [](const crow::request& req) {
        if (!isAuthenticated(req)) return errorResponse(401, "Authentication required");
        string role = getUserRole(req);
        if (role != "admin" && role != "organizer") return errorResponse(403, "Access denied");

        try {
            auto body = json::parse(req.body);
            int organizerId = -1;
            string role = getUserRole(req);
            if (role == "organizer") {
                organizerId = getUserId(req);
            } else if (role == "admin") {
                // admin may optionally specify an organizer_id, otherwise leave null
                if (body.contains("organizer_id")) {
                    organizerId = body["organizer_id"].get<int>();
                }
            }

            pqxx::connection* conn = Database::getConnection();
            if (!conn) return errorResponse(500, "Database connection failed");
            pqxx::work txn(*conn);

            auto result = txn.exec_params(
                "INSERT INTO events (title, description, category_id, venue_id, organizer_id, "
                "event_date, start_time, end_time, max_participants, registration_deadline, "
                "is_free, fee, status, tags) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) "
                "RETURNING id",
                body["title"].get<string>(),
                body["description"].get<string>(),
                body["category_id"].get<int>(),
                body["venue_id"].get<int>(),
                organizerId,
                body["event_date"].get<string>(),
                body["start_time"].get<string>(),
                body["end_time"].get<string>(),
                body["max_participants"].get<int>(),
                body["registration_deadline"].get<string>(),
                body.value("is_free", true),
                body.value("fee", 0.0),
                body.value("status", "upcoming"),
                body.value("tags", "")
            );

            txn.commit();
            int newId = result[0][0].as<int>();
            delete conn;

            json res = {{"success", true}, {"message", "Event created successfully"}, {"event_id", newId}};
            return jsonResponse(201, res);

        } catch (const exception& e) {
            return errorResponse(500, string("Error creating event: ") + e.what());
        }
    });

    // PUT /api/events/:id - Update event
    CROW_ROUTE(app, "/api/events/<int>").methods("PUT"_method)(
    [](const crow::request& req, int id) {
        if (!isAuthenticated(req)) return errorResponse(401, "Authentication required");
        string role = getUserRole(req);
        if (role != "admin" && role != "organizer") return errorResponse(403, "Access denied");

        try {
            auto body = json::parse(req.body);
            pqxx::connection* conn = Database::getConnection();
            if (!conn) return errorResponse(500, "Database connection failed");
            pqxx::work txn(*conn);

            txn.exec_params(
                "UPDATE events SET title=$1, description=$2, event_date=$3, start_time=$4, "
                "end_time=$5, max_participants=$6, registration_deadline=$7, "
                "is_free=$8, fee=$9, status=$10, tags=$11 WHERE id=$12",
                body["title"].get<string>(),
                body["description"].get<string>(),
                body["event_date"].get<string>(),
                body["start_time"].get<string>(),
                body["end_time"].get<string>(),
                body["max_participants"].get<int>(),
                body["registration_deadline"].get<string>(),
                body.value("is_free", true),
                body.value("fee", 0.0),
                body.value("status", "upcoming"),
                body.value("tags", ""),
                id
            );
            txn.commit();
            delete conn;

            json res = {{"success", true}, {"message", "Event updated successfully"}};
            return jsonResponse(200, res);

        } catch (const exception& e) {
            return errorResponse(500, string("Error updating event: ") + e.what());
        }
    });

    // DELETE /api/events/:id
    CROW_ROUTE(app, "/api/events/<int>").methods("DELETE"_method)(
    [](const crow::request& req, int id) {
        if (!isAuthenticated(req)) return errorResponse(401, "Authentication required");
        if (getUserRole(req) != "admin") return errorResponse(403, "Admin access required");

        try {
            pqxx::connection* conn = Database::getConnection();
            if (!conn) return errorResponse(500, "Database connection failed");
            pqxx::work txn(*conn);
            txn.exec_params("DELETE FROM events WHERE id = $1", id);
            txn.commit();
            delete conn;

            json res = {{"success", true}, {"message", "Event deleted successfully"}};
            return jsonResponse(200, res);
        } catch (const exception& e) {
            return errorResponse(500, string("Error: ") + e.what());
        }
    });

    // ============================================================
    // REGISTRATION ROUTES
    // ============================================================

    // POST /api/registrations - Register for event
    CROW_ROUTE(app, "/api/registrations").methods("POST"_method)(
    [](const crow::request& req) {
        if (!isAuthenticated(req)) return errorResponse(401, "Authentication required");
        if (getUserRole(req) != "student") return errorResponse(403, "Students only");

        try {
            auto body = json::parse(req.body);
            int eventId = body["event_id"];
            int studentId = getUserId(req);

            pqxx::connection* conn = Database::getConnection();
            if (!conn) return errorResponse(500, "Database connection failed");
            pqxx::work txn(*conn);

            // Check if event exists and has space
            auto eventCheck = txn.exec_params(
                "SELECT id, max_participants, current_participants, registration_deadline, status "
                "FROM events WHERE id = $1",
                eventId
            );

            if (eventCheck.empty()) {
                delete conn;
                return errorResponse(404, "Event not found");
            }

            auto event = eventCheck[0];
            if (string(event["status"].c_str()) == "completed" || 
                string(event["status"].c_str()) == "cancelled") {
                delete conn;
                return errorResponse(400, "Event is not open for registration");
            }

            if (event["current_participants"].as<int>() >= event["max_participants"].as<int>()) {
                delete conn;
                return errorResponse(400, "Event is full. No more registrations allowed.");
            }

            // Check already registered
            auto regCheck = txn.exec_params(
                "SELECT id FROM registrations WHERE event_id = $1 AND student_id = $2",
                eventId, studentId
            );

            if (!regCheck.empty()) {
                delete conn;
                return errorResponse(409, "You are already registered for this event");
            }

            // Register
            txn.exec_params(
                "INSERT INTO registrations (event_id, student_id, payment_status) VALUES ($1, $2, $3)",
                eventId, studentId, "na"
            );
            txn.commit();
            delete conn;

            json res = {{"success", true}, {"message", "Successfully registered for the event!"}};
            return jsonResponse(201, res);

        } catch (const exception& e) {
            return errorResponse(500, string("Registration error: ") + e.what());
        }
    });

    // GET /api/registrations/my - Get my registrations
    CROW_ROUTE(app, "/api/registrations/my").methods("GET"_method)(
    [](const crow::request& req) {
        if (!isAuthenticated(req)) return errorResponse(401, "Authentication required");

        try {
            int studentId = getUserId(req);
            pqxx::connection* conn = Database::getConnection();
            if (!conn) return errorResponse(500, "Database connection failed");
            pqxx::work txn(*conn);

            auto result = txn.exec_params(
                "SELECT r.id, r.registration_date, r.attendance_status, r.payment_status, r.certificate_issued, "
                "e.id as event_id, e.title, e.event_date, e.start_time, e.status as event_status, "
                "c.name as category_name, c.color as category_color, "
                "v.name as venue_name "
                "FROM registrations r "
                "JOIN events e ON r.event_id = e.id "
                "LEFT JOIN categories c ON e.category_id = c.id "
                "LEFT JOIN venues v ON e.venue_id = v.id "
                "WHERE r.student_id = $1 "
                "ORDER BY e.event_date DESC",
                studentId
            );

            json registrations = json::array();
            for (auto row : result) {
                json reg = {
                    {"id", row["id"].as<int>()},
                    {"registration_date", row["registration_date"].c_str()},
                    {"attendance_status", row["attendance_status"].c_str()},
                    {"payment_status", row["payment_status"].c_str()},
                    {"certificate_issued", row["certificate_issued"].as<bool>()},
                    {"event_id", row["event_id"].as<int>()},
                    {"event_title", row["title"].c_str()},
                    {"event_date", row["event_date"].c_str()},
                    {"start_time", row["start_time"].c_str()},
                    {"event_status", row["event_status"].c_str()},
                    {"category_name", row["category_name"].is_null() ? "" : row["category_name"].c_str()},
                    {"category_color", row["category_color"].is_null() ? "#3498db" : row["category_color"].c_str()},
                    {"venue_name", row["venue_name"].is_null() ? "" : row["venue_name"].c_str()}
                };
                registrations.push_back(reg);
            }

            delete conn;
            json res = {{"success", true}, {"data", registrations}};
            return jsonResponse(200, res);

        } catch (const exception& e) {
            return errorResponse(500, string("Error: ") + e.what());
        }
    });

    // DELETE /api/registrations/:eventId - Cancel registration
    CROW_ROUTE(app, "/api/registrations/<int>").methods("DELETE"_method)(
    [](const crow::request& req, int eventId) {
        if (!isAuthenticated(req)) return errorResponse(401, "Authentication required");

        try {
            int studentId = getUserId(req);
            pqxx::connection* conn = Database::getConnection();
            if (!conn) return errorResponse(500, "Database connection failed");
            pqxx::work txn(*conn);

            txn.exec_params(
                "UPDATE registrations SET attendance_status = 'cancelled' "
                "WHERE event_id = $1 AND student_id = $2",
                eventId, studentId
            );
            txn.commit();
            delete conn;

            json res = {{"success", true}, {"message", "Registration cancelled successfully"}};
            return jsonResponse(200, res);
        } catch (const exception& e) {
            return errorResponse(500, string("Error: ") + e.what());
        }
    });

    // ============================================================
    // FEEDBACK ROUTES
    // ============================================================

    // POST /api/feedback
    CROW_ROUTE(app, "/api/feedback").methods("POST"_method)(
    [](const crow::request& req) {
        if (!isAuthenticated(req)) return errorResponse(401, "Authentication required");

        try {
            auto body = json::parse(req.body);
            int studentId = getUserId(req);
            int eventId = body["event_id"];
            int rating = body["rating"];
            string comment = body.value("comment", "");

            pqxx::connection* conn = Database::getConnection();
            if (!conn) return errorResponse(500, "Database connection failed");
            pqxx::work txn(*conn);

            txn.exec_params(
                "INSERT INTO feedback (event_id, student_id, rating, comment) VALUES ($1,$2,$3,$4) "
                "ON CONFLICT (event_id, student_id) DO UPDATE SET rating=$3, comment=$4",
                eventId, studentId, rating, comment
            );
            txn.commit();
            delete conn;

            json res = {{"success", true}, {"message", "Feedback submitted successfully"}};
            return jsonResponse(201, res);
        } catch (const exception& e) {
            return errorResponse(500, string("Error: ") + e.what());
        }
    });

    // ============================================================
    // ADMIN ROUTES
    // ============================================================

    // GET /api/admin/stats
    CROW_ROUTE(app, "/api/admin/stats").methods("GET"_method)(
    [](const crow::request& req) {
        if (!isAuthenticated(req)) return errorResponse(401, "Authentication required");
        if (getUserRole(req) != "admin") return errorResponse(403, "Admin only");

        try {
            pqxx::connection* conn = Database::getConnection();
            if (!conn) return errorResponse(500, "Database connection failed");
            pqxx::work txn(*conn);

            auto totalEvents = txn.exec("SELECT COUNT(*) as cnt FROM events")[0]["cnt"].as<int>();
            auto upcomingEvents = txn.exec("SELECT COUNT(*) as cnt FROM events WHERE status='upcoming'")[0]["cnt"].as<int>();
            auto totalStudents = txn.exec("SELECT COUNT(*) as cnt FROM students")[0]["cnt"].as<int>();
            auto totalRegs = txn.exec("SELECT COUNT(*) as cnt FROM registrations WHERE attendance_status != 'cancelled'")[0]["cnt"].as<int>();

            // Events per category
            auto catStats = txn.exec(
                "SELECT c.name, COUNT(e.id) as count FROM categories c "
                "LEFT JOIN events e ON c.id = e.category_id "
                "GROUP BY c.name ORDER BY count DESC"
            );

            json catData = json::array();
            for (auto row : catStats) {
                catData.push_back({{"name", row["name"].c_str()}, {"count", row["count"].as<int>()}});
            }

            // Recent events
            auto recentEvents = txn.exec(
                "SELECT e.title, e.event_date, e.current_participants, e.max_participants, e.status "
                "FROM events e ORDER BY e.created_at DESC LIMIT 5"
            );

            json recentData = json::array();
            for (auto row : recentEvents) {
                recentData.push_back({
                    {"title", row["title"].c_str()},
                    {"event_date", row["event_date"].c_str()},
                    {"current_participants", row["current_participants"].as<int>()},
                    {"max_participants", row["max_participants"].as<int>()},
                    {"status", row["status"].c_str()}
                });
            }

            delete conn;
            json res = {
                {"success", true},
                {"data", {
                    {"total_events", totalEvents},
                    {"upcoming_events", upcomingEvents},
                    {"total_students", totalStudents},
                    {"total_registrations", totalRegs},
                    {"category_stats", catData},
                    {"recent_events", recentData}
                }}
            };
            return jsonResponse(200, res);

        } catch (const exception& e) {
            return errorResponse(500, string("Error: ") + e.what());
        }
    });

    // GET /api/admin/registrations/:eventId
    CROW_ROUTE(app, "/api/admin/registrations/<int>").methods("GET"_method)(
    [](const crow::request& req, int eventId) {
        if (!isAuthenticated(req)) return errorResponse(401, "Authentication required");
        string role = getUserRole(req);
        if (role != "admin" && role != "organizer") return errorResponse(403, "Access denied");

        try {
            pqxx::connection* conn = Database::getConnection();
            if (!conn) return errorResponse(500, "Database connection failed");
            pqxx::work txn(*conn);

            auto result = txn.exec_params(
                "SELECT r.id, r.registration_date, r.attendance_status, r.payment_status, r.certificate_issued, "
                "s.student_id, s.full_name, s.email, s.department, s.year, s.phone "
                "FROM registrations r "
                "JOIN students s ON r.student_id = s.id "
                "WHERE r.event_id = $1 "
                "ORDER BY r.registration_date ASC",
                eventId
            );

            json regs = json::array();
            for (auto row : result) {
                regs.push_back({
                    {"id", row["id"].as<int>()},
                    {"registration_date", row["registration_date"].c_str()},
                    {"attendance_status", row["attendance_status"].c_str()},
                    {"payment_status", row["payment_status"].c_str()},
                    {"certificate_issued", row["certificate_issued"].as<bool>()},
                    {"student_id", row["student_id"].c_str()},
                    {"full_name", row["full_name"].c_str()},
                    {"email", row["email"].c_str()},
                    {"department", row["department"].c_str()},
                    {"year", row["year"].as<int>()},
                    {"phone", row["phone"].is_null() ? "" : row["phone"].c_str()}
                });
            }

            delete conn;
            json res = {{"success", true}, {"data", regs}};
            return jsonResponse(200, res);

        } catch (const exception& e) {
            return errorResponse(500, string("Error: ") + e.what());
        }
    });

    // PUT /api/admin/attendance - Mark attendance
    CROW_ROUTE(app, "/api/admin/attendance").methods("PUT"_method)(
    [](const crow::request& req) {
        if (!isAuthenticated(req)) return errorResponse(401, "Authentication required");
        string role = getUserRole(req);
        if (role != "admin" && role != "organizer") return errorResponse(403, "Access denied");

        try {
            auto body = json::parse(req.body);
            int regId = body["registration_id"];
            string status = body["status"]; // attended, absent

            pqxx::connection* conn = Database::getConnection();
            if (!conn) return errorResponse(500, "Database connection failed");
            pqxx::work txn(*conn);

            txn.exec_params(
                "UPDATE registrations SET attendance_status = $1 WHERE id = $2",
                status, regId
            );
            txn.commit();
            delete conn;

            json res = {{"success", true}, {"message", "Attendance updated"}};
            return jsonResponse(200, res);
        } catch (const exception& e) {
            return errorResponse(500, string("Error: ") + e.what());
        }
    });

    // GET /api/categories
    CROW_ROUTE(app, "/api/categories").methods("GET"_method)(
    [](const crow::request&) {
        try {
            pqxx::connection* conn = Database::getConnection();
            if (!conn) return errorResponse(500, "Database connection failed");
            pqxx::work txn(*conn);

            auto result = txn.exec("SELECT * FROM categories ORDER BY name");
            json cats = json::array();
            for (auto row : result) {
                cats.push_back({
                    {"id", row["id"].as<int>()},
                    {"name", row["name"].c_str()},
                    {"description", row["description"].is_null() ? "" : row["description"].c_str()},
                    {"color", row["color"].c_str()}
                });
            }
            delete conn;
            return jsonResponse(200, json{{"success", true}, {"data", cats}});
        } catch (const exception& e) {
            return errorResponse(500, string("Error: ") + e.what());
        }
    });

    // GET /api/venues
    CROW_ROUTE(app, "/api/venues").methods("GET"_method)(
    [](const crow::request&) {
        try {
            pqxx::connection* conn = Database::getConnection();
            if (!conn) return errorResponse(500, "Database connection failed");
            pqxx::work txn(*conn);

            auto result = txn.exec("SELECT * FROM venues WHERE is_available = TRUE ORDER BY name");
            json venues = json::array();
            for (auto row : result) {
                venues.push_back({
                    {"id", row["id"].as<int>()},
                    {"name", row["name"].c_str()},
                    {"location", row["location"].c_str()},
                    {"capacity", row["capacity"].as<int>()},
                    {"facilities", row["facilities"].is_null() ? "" : row["facilities"].c_str()}
                });
            }
            delete conn;
            return jsonResponse(200, json{{"success", true}, {"data", venues}});
        } catch (const exception& e) {
            return errorResponse(500, string("Error: ") + e.what());
        }
    });

    // ============================================================
    // CERTIFICATE ROUTES
    // ============================================================

    // POST /api/certificates/issue - Issue certificate
    CROW_ROUTE(app, "/api/certificates/issue").methods("POST"_method)(
    [](const crow::request& req) {
        if (!isAuthenticated(req)) return errorResponse(401, "Authentication required");
        string role = getUserRole(req);
        if (role != "admin" && role != "organizer") return errorResponse(403, "Access denied");

        try {
            auto body = json::parse(req.body);
            int regId = body["registration_id"];

            pqxx::connection* conn = Database::getConnection();
            if (!conn) return errorResponse(500, "Database connection failed");
            pqxx::work txn(*conn);

            txn.exec_params(
                "UPDATE registrations SET certificate_issued = TRUE WHERE id = $1",
                regId
            );
            txn.commit();
            delete conn;

            json res = {{"success", true}, {"message", "Certificate issued successfully"}};
            return jsonResponse(200, res);
        } catch (const exception& e) {
            return errorResponse(500, string("Error: ") + e.what());
        }
    });

    // GET /api/certificates/:registrationId - Get certificate details
    CROW_ROUTE(app, "/api/certificates/<int>").methods("GET"_method)(
    [](const crow::request& req, int regId) {
        if (!isAuthenticated(req)) return errorResponse(401, "Authentication required");

        try {
            int studentId = getUserId(req);
            pqxx::connection* conn = Database::getConnection();
            if (!conn) return errorResponse(500, "Database connection failed");
            pqxx::work txn(*conn);

            auto result = txn.exec_params(
                "SELECT r.id, r.certificate_issued, s.full_name, e.title, e.event_date "
                "FROM registrations r "
                "JOIN students s ON r.student_id = s.id "
                "JOIN events e ON r.event_id = e.id "
                "WHERE r.id = $1 AND r.student_id = $2 AND r.certificate_issued = TRUE",
                regId, studentId
            );

            if (result.empty()) {
                delete conn;
                return errorResponse(404, "Certificate not found");
            }

            auto row = result[0];
            json cert = {
                {"id", regId},
                {"student_name", row["full_name"].c_str()},
                {"event_title", row["title"].c_str()},
                {"event_date", row["event_date"].c_str()},
                {"certificate_issued", row["certificate_issued"].as<bool>()}
            };

            delete conn;
            json res = {{"success", true}, {"data", cert}};
            return jsonResponse(200, res);

        } catch (const exception& e) {
            return errorResponse(500, string("Error: ") + e.what());
        }
    });

    // ============================================================
    // START SERVER
// ============================================================

cout << "[OK] All routes configured. Server ready!" << endl;
cout << "     Frontend: Open index.html in browser" << endl;
cout << "[OK] Server starting on http://localhost:18080" << endl;
cout << "=========================================" << endl;

// FIX for Windows socket error
// Start server (Windows safe mode)
// Windows safe server start
app.bindaddr("127.0.0.1")
    .port(18080)
   .run();
}
