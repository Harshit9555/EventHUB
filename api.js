/**
 * ============================================================
 * COLLEGE EVENT MANAGEMENT - API CLIENT
 * Connects to C++ Crow REST API Backend
 * ============================================================
 */

const API_BASE = 'http://localhost:8080/api';

// Storage helpers
const Storage = {
    get: (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
    set: (key, val) => localStorage.setItem(key, JSON.stringify(val)),
    remove: (key) => localStorage.removeItem(key)
};

// Current user state
let currentUser = Storage.get('currentUser');
let currentToken = Storage.get('authToken');

// ============================================================
// API HELPER
// ============================================================
const API = {
    async request(method, endpoint, data = null) {
        const opts = {
            method,
            headers: {
                'Content-Type': 'application/json',
                ...(currentToken ? { 'Authorization': `Bearer ${currentToken}` } : {})
            }
        };
        if (data) opts.body = JSON.stringify(data);

        try {
            const res = await fetch(`${API_BASE}${endpoint}`, opts);
            const json = await res.json();
            return { ok: res.ok, status: res.status, data: json };
        } catch (e) {
            // If backend not running, use mock data
            console.warn('Backend not available, using mock data');
            return { ok: false, status: 0, error: 'Backend not connected' };
        }
    },

    get: (endpoint) => API.request('GET', endpoint),
    post: (endpoint, data) => API.request('POST', endpoint, data),
    put: (endpoint, data) => API.request('PUT', endpoint, data),
    delete: (endpoint) => API.request('DELETE', endpoint)
};

// ============================================================
// MOCK DATA (when C++ backend is not running)
// For demonstration and testing purposes
// ============================================================
const MOCK = {
    categories: [
        { id: 1, name: 'Technical', description: 'Hackathons, coding contests', color: '#2ecc71' },
        { id: 2, name: 'Cultural', description: 'Music, dance, arts', color: '#e74c3c' },
        { id: 3, name: 'Sports', description: 'Athletic events', color: '#f39c12' },
        { id: 4, name: 'Academic', description: 'Seminars, workshops', color: '#3498db' },
        { id: 5, name: 'Social', description: 'Community events', color: '#9b59b6' },
        { id: 6, name: 'Career', description: 'Job fairs, industry talks', color: '#1abc9c' }
    ],
    venues: [
        { id: 1, name: 'Main Auditorium', location: 'Block A, Ground Floor', capacity: 500 },
        { id: 2, name: 'Seminar Hall 1', location: 'Block B, 2nd Floor', capacity: 100 },
        { id: 3, name: 'Open Air Theatre', location: 'Campus Ground', capacity: 1000 },
        { id: 4, name: 'Computer Lab 3', location: 'Block C, 1st Floor', capacity: 60 },
        { id: 5, name: 'Sports Complex', location: 'East Campus', capacity: 2000 },
        { id: 6, name: 'Conference Room', location: 'Admin Block, 3rd Floor', capacity: 40 }
    ],
    events: [
        { id: 1, title: 'National Hackathon 2025', description: 'A 24-hour national level hackathon open to all students. Build innovative solutions for real-world problems. Top 3 teams win exciting prizes worth ₹50,000!', category_id: 1, category_name: 'Technical', category_color: '#2ecc71', venue_name: 'Main Auditorium', venue_location: 'Block A, Ground Floor', venue_capacity: 500, venue_facilities: 'AC, Projector, Sound System', organizer_id: 1, organizer_name: 'Prof. Rajesh Sharma', organizer_email: 'sharma@college.edu', organizer_dept: 'Computer Science', event_date: '2025-03-15', start_time: '09:00', end_time: '09:00', max_participants: 200, current_participants: 156, registration_deadline: '2025-03-10', is_free: false, fee: 200.00, status: 'upcoming', tags: 'hackathon,coding,prizes', avg_rating: 0, review_count: 0 },
        { id: 2, title: 'Annual Cultural Fest – Utsav 2025', description: 'Grand annual cultural festival featuring music, dance, drama, art exhibitions, food stalls and many more cultural activities. Come celebrate the spirit of creativity and talent!', category_id: 2, category_name: 'Cultural', category_color: '#e74c3c', venue_name: 'Open Air Theatre', venue_location: 'Campus Ground', venue_capacity: 1000, venue_facilities: 'Stage, Lighting, PA System', organizer_id: 2, organizer_name: 'Prof. Meena Gupta', organizer_email: 'gupta@college.edu', organizer_dept: 'Electronics', event_date: '2025-03-20', start_time: '10:00', end_time: '22:00', max_participants: 1000, current_participants: 342, registration_deadline: '2025-03-18', is_free: true, fee: 0.00, status: 'upcoming', tags: 'cultural,music,dance,festival', avg_rating: 0, review_count: 0 },
        { id: 3, title: 'AI & Machine Learning Workshop', description: 'Hands-on workshop on Artificial Intelligence and Machine Learning. Learn Python, TensorFlow, and build your first ML model with guidance from industry experts.', category_id: 1, category_name: 'Technical', category_color: '#2ecc71', venue_name: 'Computer Lab 3', venue_location: 'Block C, 1st Floor', venue_capacity: 60, venue_facilities: 'Computers, AC, Projector', organizer_name: 'Prof. Rajesh Sharma', organizer_email: 'sharma@college.edu', organizer_dept: 'Computer Science', event_date: '2025-03-08', start_time: '10:00', end_time: '17:00', max_participants: 60, current_participants: 58, registration_deadline: '2025-03-05', is_free: false, fee: 500.00, status: 'upcoming', tags: 'AI,ML,workshop,python', avg_rating: 0, review_count: 0 },
        { id: 4, title: 'Inter-College Cricket Tournament', description: 'Annual inter-college cricket tournament. Teams from 10+ colleges competing for the championship trophy. Support your college team and enjoy exciting cricket action!', category_id: 3, category_name: 'Sports', category_color: '#f39c12', venue_name: 'Sports Complex', venue_location: 'East Campus', venue_capacity: 2000, venue_facilities: 'Outdoor Ground, Changing Rooms', organizer_name: 'Prof. Meena Gupta', organizer_email: 'gupta@college.edu', organizer_dept: 'Electronics', event_date: '2025-03-25', start_time: '08:00', end_time: '18:00', max_participants: 500, current_participants: 89, registration_deadline: '2025-03-20', is_free: true, fee: 0.00, status: 'upcoming', tags: 'cricket,sports,tournament', avg_rating: 0, review_count: 0 },
        { id: 5, title: 'Career Fair 2025', description: 'Connect with 50+ top companies. On-the-spot interviews, internship offers, and full-time positions available for students from all departments.', category_id: 6, category_name: 'Career', category_color: '#1abc9c', venue_name: 'Main Auditorium', venue_location: 'Block A, Ground Floor', venue_capacity: 500, venue_facilities: 'AC, Projector, Sound System',Organizer_name: 'Prof. Rajesh Sharma', organizer_email: 'sharma@college.edu', organizer_dept: 'Computer Science', event_date: '2025-04-05', start_time: '09:00', end_time: '17:00', max_participants: 500, current_participants: 201, registration_deadline: '2025-04-01', is_free: true, fee: 0.00, status: 'upcoming', tags: 'career,jobs,internship,placement', avg_rating: 0, review_count: 0 },
        { id: 6, title: 'Photography Contest – Campus Life', description: 'Express yourself through the lens! Submit your best photos on the theme "Life on Campus". Amazing prizes for top 3 winners including DSLR camera.', category_id: 2, category_name: 'Cultural', category_color: '#e74c3c', venue_name: 'Seminar Hall 1', venue_location: 'Block B, 2nd Floor', venue_capacity: 100, venue_facilities: 'AC, Projector, Whiteboard', organizer_name: 'Prof. Meena Gupta', organizer_email: 'gupta@college.edu', organizer_dept: 'Electronics', event_date: '2025-02-20', start_time: '10:00', end_time: '16:00', max_participants: 100, current_participants: 67, registration_deadline: '2025-02-15', is_free: false, fee: 100.00, status: 'completed', tags: 'photography,art,contest', avg_rating: 4.3, review_count: 28 },
        { id: 7, title: 'Technical Quiz Competition', description: 'Test your technical knowledge in this exciting quiz competition covering CS, Electronics, and Engineering concepts. Individual participation. Cash prizes for winners!', category_id: 4, category_name: 'Academic', category_color: '#3498db', venue_name: 'Seminar Hall 1', venue_location: 'Block B, 2nd Floor', venue_capacity: 100, venue_facilities: 'AC, Projector, Whiteboard', organizer_name: 'Prof. Rajesh Sharma', organizer_email: 'sharma@college.edu', organizer_dept: 'Computer Science', event_date: '2025-04-10', start_time: '11:00', end_time: '14:00', max_participants: 100, current_participants: 45, registration_deadline: '2025-04-08', is_free: false, fee: 50.00, status: 'upcoming', tags: 'quiz,technical,competition', avg_rating: 0, review_count: 0 }
    ],
    myRegistrations: [],
    allRegistrations: []  // Global tracking of all registrations
};

// mock accounts for offline auth fallback
const MOCK_USERS = {
    admin: { username: 'admin', password: 'admin123', role: 'admin', full_name: 'System Administrator', email: 'admin@college.edu', id: 1 },
    prof_sharma: { username: 'prof_sharma', password: 'organizer123', role: 'organizer', full_name: 'Prof. Rajesh Sharma', email: 'sharma@college.edu', id: 1 },
    rahul_cs: { username: 'rahul_cs', password: 'student123', role: 'student', full_name: 'Rahul Kumar', email: 'rahul@student.edu', id: 1 }
};


// ============================================================
// API WRAPPER WITH MOCK FALLBACK
// ============================================================
const EventAPI = {
    // ---- AUTH ----
    async login(username, password, role) {
        const res = await API.post('/auth/login', { username, password, role });
        if (res.ok && res.data.success) return res.data;

        // backend error or offline - try mock fallback
        let fallbackUser = MOCK_USERS[username];

        // If not found by username, try to find by email
        if (!fallbackUser) {
            fallbackUser = Object.values(MOCK_USERS).find(u => u.email === username);
        }

        if (fallbackUser && fallbackUser.password === password && fallbackUser.role === role) {
            const token = 'mock_token_' + Date.now();
            return {
                success: true,
                token,
                user: {
                    id: fallbackUser.id,
                    username: fallbackUser.username,
                    full_name: fallbackUser.full_name,
                    email: fallbackUser.email,
                    role,
                    department: fallbackUser.department || 'N/A',
                    year: fallbackUser.year || 0
                }
            };
        }

        const msg = res.data?.error || res.error || 'Login failed. Please check your credentials.';
        throw new Error(msg);
    },

    async register(data) {
        const res = await API.post('/auth/register', data);
        if (res.ok) return res.data;
        // if backend unreachable, res.error will be set
        if (res.error) {
            // try mock fallback registration
            if (!MOCK_USERS[data.username]) {
                const newId = Object.keys(MOCK_USERS).length + 1;
                MOCK_USERS[data.username] = {
                    username: data.username,
                    password: data.password,
                    role: 'student',
                    full_name: data.full_name,
                    email: data.email,
                    id: newId
                };
                return { success: true, message: 'Registration successful! You can now login.' };
            } else {
                throw new Error('Username already exists (offline)');
            }
        }
        if (res.data?.error) throw new Error(res.data.error);
        throw new Error('Registration failed');
    },

    async logout() {
        await API.post('/auth/logout', {});
    },

    // ---- EVENTS ----
    async getEvents(filters = {}) {
        const params = new URLSearchParams(filters).toString();
        const res = await API.get(`/events${params ? '?' + params : ''}`);
        if (res.ok && res.data.success) return res.data.data;

        // Mock fallback with filters
        let events = [...MOCK.events];
        if (filters.status) events = events.filter(e => e.status === filters.status);
        if (filters.category) events = events.filter(e => e.category_name === filters.category);
        if (filters.search) {
            const s = filters.search.toLowerCase();
            events = events.filter(e => e.title.toLowerCase().includes(s) || e.description.toLowerCase().includes(s));
        }
        if (filters.organizer_id) {
            events = events.filter(e => e.organizer_id == filters.organizer_id || e.organizer_id == null);
        }
        return events;
    },

    async getEvent(id) {
        const res = await API.get(`/events/${id}`);
        if (res.ok && res.data.success) return res.data.data;
        return MOCK.events.find(e => e.id === id);
    },

    async createEvent(data) {
        const res = await API.post('/events', data);
        if (res.ok && res.data.success) return res.data;

        // Mock: add to local events
        const newEvent = {
            id: MOCK.events.length + 1,
            ...data,
            current_participants: 0,
            is_free: data.fee === 0,
            status: 'upcoming',
            category_name: MOCK.categories.find(c => c.id === parseInt(data.category_id))?.name || '',
            category_color: MOCK.categories.find(c => c.id === parseInt(data.category_id))?.color || '#3498db',
            venue_name: MOCK.venues.find(v => v.id === parseInt(data.venue_id))?.name || '',
            venue_location: MOCK.venues.find(v => v.id === parseInt(data.venue_id))?.location || '',
            organizer_name: currentUser?.full_name || '',
            avg_rating: 0, review_count: 0
        };
        MOCK.events.unshift(newEvent);
        return { success: true, event_id: newEvent.id };
    },

    async updateEvent(id, data) {
        const res = await API.put(`/events/${id}`, data);
        if (res.ok && res.data.success) return res.data;
        // Mock update
        const idx = MOCK.events.findIndex(e => e.id === id);
        if (idx !== -1) Object.assign(MOCK.events[idx], data);
        return { success: true };
    },

    async deleteEvent(id) {
        const res = await API.delete(`/events/${id}`);
        if (res.ok && res.data.success) return res.data;
        MOCK.events = MOCK.events.filter(e => e.id !== id);
        return { success: true };
    },

    // ---- REGISTRATIONS ----
    async register_event(eventId) {
        const res = await API.post('/registrations', { event_id: eventId });
        if (res.ok && res.data.success) return res.data;
        if (res.data?.error) throw new Error(res.data.error);

        // Mock
        const already = MOCK.myRegistrations.find(r => r.event_id === eventId);
        if (already) throw new Error('You are already registered for this event');
        const event = MOCK.events.find(e => e.id === eventId);
        if (!event) throw new Error('Event not found');
        if (event.current_participants >= event.max_participants) throw new Error('Event is full');

        const registration = {
            id: Date.now(),
            event_id: eventId,
            event_title: event.title,
            event_date: event.event_date,
            start_time: event.start_time,
            student_id: currentUser?.username || 'CS2021001',
            student_name: currentUser?.full_name || 'Unknown Student',
            email: currentUser?.email || 'student@college.edu',
            department: currentUser?.department || 'Computer Science',
            year: currentUser?.year || 2,
            event_status: event.status,
            registration_date: new Date().toISOString(),
            attendance_status: 'registered',
            payment_status: 'paid',
            certificate_issued: false,
            category_name: event.category_name,
            category_color: event.category_color,
            venue_name: event.venue_name
        };

        // Add to both collections
        MOCK.myRegistrations.push(registration);
        MOCK.allRegistrations.push(registration);
        event.current_participants++;
        return { success: true, message: 'Successfully registered for the event!' };
    },

    async getMyRegistrations() {
        const res = await API.get('/registrations/my');
        if (res.ok && res.data.success) return res.data.data;
        return MOCK.myRegistrations;
    },

    async cancelRegistration(eventId) {
        const res = await API.delete(`/registrations/${eventId}`);
        if (res.ok && res.data.success) return res.data;
        // Mock - update both collections
        const myIdx = MOCK.myRegistrations.findIndex(r => r.event_id === eventId);
        if (myIdx !== -1) {
            MOCK.myRegistrations[myIdx].attendance_status = 'cancelled';
        }
        const allIdx = MOCK.allRegistrations.findIndex(r => r.event_id === eventId);
        if (allIdx !== -1) {
            MOCK.allRegistrations[allIdx].attendance_status = 'cancelled';
        }
        const event = MOCK.events.find(e => e.id === eventId);
        if (event && event.current_participants > 0) event.current_participants--;
        return { success: true };
    },

    // ---- FEEDBACK ----
    async submitFeedback(eventId, rating, comment) {
        const res = await API.post('/feedback', { event_id: eventId, rating, comment });
        if (res.ok) return res.data;
        return { success: true };
    },

    // ---- ADMIN ----
    async getAdminStats() {
        const res = await API.get('/admin/stats');
        if (res.ok && res.data.success) return res.data.data;
        // Mock stats
        return {
            total_events: MOCK.events.length,
            upcoming_events: MOCK.events.filter(e => e.status === 'upcoming').length,
            total_students: 245,
            total_registrations: MOCK.events.reduce((s, e) => s + e.current_participants, 0),
            category_stats: MOCK.categories.map(c => ({
                name: c.name, count: MOCK.events.filter(e => e.category_name === c.name).length
            })),
            recent_events: MOCK.events.slice(0, 5).map(e => ({
                title: e.title, event_date: e.event_date,
                current_participants: e.current_participants,
                max_participants: e.max_participants, status: e.status
            }))
        };
    },

    async getEventRegistrations(eventId) {
        const res = await API.get(`/admin/registrations/${eventId}`);
        if (res.ok && res.data.success) return res.data.data;

        // Return actual registrations from global tracking
        return MOCK.allRegistrations.filter(r => r.event_id === eventId);
    },

    async getCategories() {
        const res = await API.get('/categories');
        if (res.ok && res.data.success) return res.data.data;
        return MOCK.categories;
    },

    async getVenues() {
        const res = await API.get('/venues');
        if (res.ok && res.data.success) return res.data.data;
        return MOCK.venues;
    },

    // ---- CERTIFICATES ----
    async issueCertificate(registrationId) {
        const res = await API.post(`/certificates/issue`, { registration_id: registrationId });
        if (res.ok && res.data.success) return res.data;

        // Mock - update both collections
        for (let registration of MOCK.allRegistrations) {
            if (registration.id === registrationId) {
                registration.certificate_issued = true;
                break;
            }
        }
        for (let registration of MOCK.myRegistrations) {
            if (registration.id === registrationId) {
                registration.certificate_issued = true;
                break;
            }
        }
        return { success: true };
    },

    async getCertificate(registrationId) {
        const res = await API.get(`/certificates/${registrationId}`);
        if (res.ok && res.data.success) return res.data.data;
        return null;
    }
};
