-- ============================================================
-- COLLEGE EVENT MANAGEMENT SYSTEM - DATABASE SCHEMA
-- PostgreSQL Schema
-- ============================================================

-- Drop existing tables if they exist (for fresh setup)
DROP TABLE IF EXISTS registrations CASCADE;
DROP TABLE IF EXISTS feedback CASCADE;
DROP TABLE IF EXISTS event_organizers CASCADE;
DROP TABLE IF EXISTS events CASCADE;
DROP TABLE IF EXISTS students CASCADE;
DROP TABLE IF EXISTS organizers CASCADE;
DROP TABLE IF EXISTS admins CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS venues CASCADE;

-- ========================
-- CATEGORIES TABLE
-- ========================
CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    color VARCHAR(7) DEFAULT '#3498db',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========================
-- VENUES TABLE
-- ========================
CREATE TABLE venues (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    location VARCHAR(255) NOT NULL,
    capacity INTEGER NOT NULL,
    facilities TEXT,
    is_available BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========================
-- ADMINS TABLE
-- ========================
CREATE TABLE admins (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP
);

-- ========================
-- ORGANIZERS TABLE
-- ========================
CREATE TABLE organizers (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    department VARCHAR(100),
    phone VARCHAR(15),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========================
-- STUDENTS TABLE
-- ========================
CREATE TABLE students (
    id SERIAL PRIMARY KEY,
    student_id VARCHAR(20) NOT NULL UNIQUE,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    department VARCHAR(100) NOT NULL,
    year INTEGER CHECK (year BETWEEN 1 AND 6),
    phone VARCHAR(15),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========================
-- EVENTS TABLE
-- ========================
CREATE TABLE events (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    venue_id INTEGER REFERENCES venues(id) ON DELETE SET NULL,
    organizer_id INTEGER REFERENCES organizers(id) ON DELETE SET NULL,
    event_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    max_participants INTEGER NOT NULL DEFAULT 100,
    current_participants INTEGER DEFAULT 0,
    registration_deadline DATE NOT NULL,
    is_free BOOLEAN DEFAULT TRUE,
    fee DECIMAL(10,2) DEFAULT 0.00,
    status VARCHAR(20) DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'ongoing', 'completed', 'cancelled')),
    banner_url VARCHAR(500),
    tags TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========================
-- REGISTRATIONS TABLE
-- ========================
CREATE TABLE registrations (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    registration_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    attendance_status VARCHAR(20) DEFAULT 'registered' CHECK (attendance_status IN ('registered', 'attended', 'absent', 'cancelled')),
    payment_status VARCHAR(20) DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'refunded', 'na')),
    certificate_issued BOOLEAN DEFAULT FALSE,
    notes TEXT,
    UNIQUE(event_id, student_id)
);

-- ========================
-- FEEDBACK TABLE
-- ========================
CREATE TABLE feedback (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    rating INTEGER CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(event_id, student_id)
);

-- ========================
-- EVENT ORGANIZERS (many-to-many)
-- ========================
CREATE TABLE event_organizers (
    event_id INTEGER REFERENCES events(id) ON DELETE CASCADE,
    organizer_id INTEGER REFERENCES organizers(id) ON DELETE CASCADE,
    role VARCHAR(50) DEFAULT 'co-organizer',
    PRIMARY KEY (event_id, organizer_id)
);

-- ========================
-- INDEXES FOR PERFORMANCE
-- ========================
CREATE INDEX idx_events_date ON events(event_date);
CREATE INDEX idx_events_status ON events(status);
CREATE INDEX idx_events_category ON events(category_id);
CREATE INDEX idx_registrations_student ON registrations(student_id);
CREATE INDEX idx_registrations_event ON registrations(event_id);
CREATE INDEX idx_students_dept ON students(department);

-- ========================
-- TRIGGERS
-- ========================

-- Auto-update participant count
CREATE OR REPLACE FUNCTION update_participant_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' AND NEW.attendance_status != 'cancelled' THEN
        UPDATE events SET current_participants = current_participants + 1 WHERE id = NEW.event_id;
    ELSIF TG_OP = 'UPDATE' AND OLD.attendance_status != 'cancelled' AND NEW.attendance_status = 'cancelled' THEN
        UPDATE events SET current_participants = current_participants - 1 WHERE id = NEW.event_id;
    ELSIF TG_OP = 'DELETE' AND OLD.attendance_status != 'cancelled' THEN
        UPDATE events SET current_participants = current_participants - 1 WHERE id = OLD.event_id;
    END IF;
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_registration_count
AFTER INSERT OR UPDATE OR DELETE ON registrations
FOR EACH ROW EXECUTE FUNCTION update_participant_count();

-- Auto-update events.updated_at
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_events_updated
BEFORE UPDATE ON events
FOR EACH ROW EXECUTE FUNCTION update_timestamp();

-- ========================
-- SEED DATA
-- ========================

INSERT INTO categories (name, description, color) VALUES
    ('Technical', 'Hackathons, coding contests, tech talks', '#2ecc71'),
    ('Cultural', 'Music, dance, drama, arts', '#e74c3c'),
    ('Sports', 'Athletic events and tournaments', '#f39c12'),
    ('Academic', 'Seminars, workshops, conferences', '#3498db'),
    ('Social', 'Community events, volunteering', '#9b59b6'),
    ('Career', 'Job fairs, industry talks', '#1abc9c');

INSERT INTO venues (name, location, capacity, facilities) VALUES
    ('Main Auditorium', 'Block A, Ground Floor', 500, 'AC, Projector, Sound System, Stage'),
    ('Seminar Hall 1', 'Block B, 2nd Floor', 100, 'AC, Projector, Whiteboard'),
    ('Open Air Theatre', 'Campus Ground', 1000, 'Stage, Lighting, PA System'),
    ('Computer Lab 3', 'Block C, 1st Floor', 60, 'Computers, AC, Projector'),
    ('Sports Complex', 'East Campus', 2000, 'Outdoor Ground, Changing Rooms'),
    ('Conference Room', 'Admin Block, 3rd Floor', 40, 'AC, Video Conferencing, Whiteboard');

INSERT INTO admins (username, password_hash, email, full_name) VALUES
    ('admin', '7572152304808164', 'admin@college.edu', 'System Administrator');
-- Note: password is 'admin123' (simple djb2 hash)

INSERT INTO organizers (username, password_hash, email, full_name, department, phone) VALUES
    ('prof_sharma', '8980703175422416581612', 'sharma@college.edu', 'Prof. Rajesh Sharma', 'Computer Science', '9876543210'),
    ('prof_gupta', '8980703175422416581612', 'gupta@college.edu', 'Prof. Meena Gupta', 'Electronics', '9876543211');

INSERT INTO students (student_id, username, password_hash, email, full_name, department, year, phone) VALUES
    ('CS2021001', 'rahul_cs', '8246932103405915586', 'rahul@student.college.edu', 'Rahul Kumar', 'Computer Science', 3, '9876500001'),
    ('EC2022005', 'priya_ec', '8246932103405915586', 'priya@student.college.edu', 'Priya Singh', 'Electronics', 2, '9876500002'),
    ('ME2021010', 'arjun_me', '8246932103405915586', 'arjun@student.college.edu', 'Arjun Patel', 'Mechanical', 3, '9876500003');

INSERT INTO events (title, description, category_id, venue_id, organizer_id, event_date, start_time, end_time, max_participants, registration_deadline, is_free, fee, status, tags) VALUES
    ('National Hackathon 2025', 'A 24-hour national level hackathon open to all students. Build innovative solutions for real-world problems. Top 3 teams win exciting prizes!', 1, 1, 1, '2025-03-15', '09:00', '09:00', 200, '2025-03-10', FALSE, 200.00, 'upcoming', 'hackathon,coding,prizes'),
    ('Annual Cultural Fest - Utsav 2025', 'Grand annual cultural festival featuring music, dance, drama, art exhibitions and many more cultural activities. Come celebrate the spirit of creativity!', 2, 3, 2, '2025-03-20', '10:00', '22:00', 1000, '2025-03-18', TRUE, 0.00, 'upcoming', 'cultural,music,dance,festival'),
    ('AI & Machine Learning Workshop', 'Hands-on workshop on Artificial Intelligence and Machine Learning. Learn Python, TensorFlow, and build your first ML model.', 1, 4, 1, '2025-03-08', '10:00', '17:00', 60, '2025-03-05', FALSE, 500.00, 'upcoming', 'AI,ML,workshop,python'),
    ('Inter-College Cricket Tournament', 'Annual inter-college cricket tournament. Teams from 10+ colleges competing. Support your college team!', 3, 5, 2, '2025-03-25', '08:00', '18:00', 500, '2025-03-20', TRUE, 0.00, 'upcoming', 'cricket,sports,tournament'),
    ('Career Fair 2025', 'Connect with 50+ top companies. On-the-spot interviews, internship offers, and full-time positions available for all departments.', 6, 1, 1, '2025-04-05', '09:00', '17:00', 500, '2025-04-01', TRUE, 0.00, 'upcoming', 'career,jobs,internship,placement'),
    ('Photography Contest', 'Express yourself through the lens! Submit your best photos on the theme "Life on Campus". Amazing prizes for top 3 winners.', 2, 2, 2, '2025-02-20', '10:00', '16:00', 100, '2025-02-15', FALSE, 100.00, 'completed', 'photography,art,contest');
