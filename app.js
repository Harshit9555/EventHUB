/**
 * ============================================================
 * COLLEGE EVENT MANAGEMENT - MAIN APP
 * ============================================================
 */

// ============================================================
// STATE
// ============================================================
let allEvents = [];
let myRegistrations = [];
let categories = [];
let venues = [];
let selectedRole = 'student';
let activeTab = 'registered';
let categoriesLoaded = false;
let venuesLoaded = false;

// ============================================================
// INIT
// ============================================================
window.addEventListener('DOMContentLoaded', async () => {
    // Hide preloader
    setTimeout(() => {
        document.getElementById('preloader').classList.add('hide');
    }, 1500);

    // Set up navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            navigateTo(link.dataset.page);
        });
    });

    // Hamburger menu
    document.getElementById('hamburger').addEventListener('click', () => {
        document.getElementById('navLinks').classList.toggle('open');
    });

    // user dropdown toggle (desktop hover handled by CSS)
    const navUser = document.getElementById('navUser');
    if (navUser) {
        navUser.addEventListener('click', (e) => {
            e.stopPropagation(); // prevent document listener from immediately closing
            navUser.classList.toggle('open');
        });
        // clicking anywhere else should close the dropdown
        document.addEventListener('click', (e) => {
            if (!navUser.contains(e.target)) {
                navUser.classList.remove('open');
            }
        });
    }

    // Star rating
    setupStarRating();

    // Init auth state
    updateAuthUI();

    // Load initial data
    await loadCategories();
    await loadHomeData();
});

// ============================================================
// NAVIGATION
// ============================================================
function navigateTo(page) {
    // Stop my events refresh if navigating away from that page
    if (page !== 'my-events' && myEventsRefreshInterval) {
        clearInterval(myEventsRefreshInterval);
        myEventsRefreshInterval = null;
    }
    
    // Check auth for protected pages
    if ((page === 'my-events' || page === 'admin' || page === 'organizer') && !currentUser) {
        showModal('loginModal');
        showToast('Please login to access this page', 'info');
        return;
    }
    if (page === 'admin' && currentUser?.role !== 'admin') {
        showToast('Admin access required', 'error');
        return;
    }
    if (page === 'organizer' && currentUser?.role !== 'organizer') {
        showToast('Organizer access required', 'error');
        return;
    }

    // Hide all pages
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));

    // Show selected page
    const pageEl = document.getElementById(`page-${page}`);
    if (pageEl) pageEl.classList.add('active');

    const navLink = document.querySelector(`[data-page="${page}"]`);
    if (navLink) navLink.classList.add('active');

    // Load page data
    switch(page) {
        case 'home': loadHomeData(); break;
        case 'events': loadEventsPage(); break;
        case 'my-events': loadMyEvents(); break;
        case 'admin': loadAdminDashboard(); break;
        case 'organizer': loadOrganizerPanel(); break;
    }

    // Close hamburger menu
    document.getElementById('navLinks').classList.remove('open');

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ============================================================
// AUTH
// ============================================================
function updateAuthUI() {
    const guestEl = document.getElementById('navGuest');
    const userEl = document.getElementById('navUser');

    if (currentUser) {
        guestEl.style.display = 'none';
        userEl.style.display = 'flex';

        document.getElementById('userName').textContent = currentUser.full_name || currentUser.username;
        const roleText = currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1);
        const offlineIndicator = currentUser.offline_mode ? ' (Offline)' : '';
        document.getElementById('userRole').textContent = roleText + offlineIndicator;

        const avatar = document.getElementById('userAvatar');
        avatar.textContent = (currentUser.full_name || currentUser.username).charAt(0).toUpperCase();

        // Show/hide role-specific links
        const authHide = document.querySelectorAll('.nav-auth-hide');
        authHide.forEach(el => el.style.display = 'flex');

        if (currentUser.role === 'admin') {
            document.querySelectorAll('.nav-admin-only').forEach(el => el.style.display = 'flex');
        }
        if (currentUser.role === 'organizer') {
            document.querySelectorAll('.nav-organizer-only').forEach(el => el.style.display = 'flex');
        }
        
        if (currentUser.offline_mode) {
            showToast('⚠️ You are using offline login. Some features may not be available.', 'warning');
        }
    } else {
        guestEl.style.display = 'flex';
        userEl.style.display = 'none';
        document.querySelectorAll('.nav-auth-hide').forEach(el => el.style.display = 'none');
        document.querySelectorAll('.nav-admin-only').forEach(el => el.style.display = 'none');
        document.querySelectorAll('.nav-organizer-only').forEach(el => el.style.display = 'none');
    }
}

async function login() {
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    const errEl = document.getElementById('loginError');
    const loginBtn = document.querySelector('#loginModal .btn-primary');
    errEl.style.display = 'none';

    if (!username || !password) {
        errEl.textContent = 'Please enter username and password';
        errEl.style.display = 'block';
        return;
    }

    try {
        // Show loading state
        loginBtn.disabled = true;
        loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing In...';

        const result = await EventAPI.login(username, password, selectedRole);
        currentUser = result.user;
        currentToken = result.token;
        Storage.set('currentUser', currentUser);
        Storage.set('authToken', currentToken);

        // Clear form fields
        document.getElementById('loginUsername').value = '';
        document.getElementById('loginPassword').value = '';

        closeModal('loginModal');
        updateAuthUI();
        showToast(`Welcome, ${currentUser.full_name}! 🎉`, 'success');

        // Navigate to appropriate dashboard
        if (currentUser.role === 'admin') navigateTo('admin');
        else if (currentUser.role === 'organizer') navigateTo('organizer');
        else navigateTo('home');
    } catch (err) {
        errEl.textContent = err.message;
        errEl.style.display = 'block';
    } finally {
        // Reset button state
        loginBtn.disabled = false;
        loginBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Sign In';
    }
}

async function register() {
    const errEl = document.getElementById('registerError');
    const successEl = document.getElementById('registerSuccess');
    const registerBtn = document.querySelector('#registerModal .btn-primary');
    errEl.style.display = 'none';
    successEl.style.display = 'none';

    const data = {
        student_id: document.getElementById('regStudentId').value.trim(),
        username: document.getElementById('regUsername').value.trim(),
        password: document.getElementById('regPassword').value,
        email: document.getElementById('regEmail').value.trim(),
        full_name: document.getElementById('regFullName').value.trim(),
        department: document.getElementById('regDepartment').value,
        year: parseInt(document.getElementById('regYear').value)
    };

    if (!data.student_id || !data.username || !data.password || !data.email || !data.full_name || !data.department || !data.year) {
        errEl.textContent = 'Please fill in all required fields';
        errEl.style.display = 'block';
        return;
    }

    // basic email format check
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(data.email)) {
        errEl.textContent = 'Please enter a valid email address';
        errEl.style.display = 'block';
        return;
    }

    if (data.password.length < 6) {
        errEl.textContent = 'Password must be at least 6 characters';
        errEl.style.display = 'block';
        return;
    }

    try {
        // Show loading state
        registerBtn.disabled = true;
        registerBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating Account...';

        const result = await EventAPI.register(data);
        successEl.textContent = result.message;
        successEl.style.display = 'block';
        showToast('Registration successful! Logging you in...', 'success');

        // automatically log in the new user
        const loginRes = await EventAPI.login(data.username, data.password, 'student');
        currentUser = loginRes.user;
        currentToken = loginRes.token;
        Storage.set('currentUser', currentUser);
        Storage.set('authToken', currentToken);
        updateAuthUI();

        // Clear form fields
        document.getElementById('regStudentId').value = '';
        document.getElementById('regUsername').value = '';
        document.getElementById('regPassword').value = '';
        document.getElementById('regEmail').value = '';
        document.getElementById('regFullName').value = '';
        document.getElementById('regDepartment').value = '';
        document.getElementById('regYear').value = '';

        closeModal('registerModal');
        navigateTo('home');
    } catch (err) {
        errEl.textContent = err.message;
        errEl.style.display = 'block';
    } finally {
        // Reset button state
        registerBtn.disabled = false;
        registerBtn.innerHTML = '<i class="fas fa-user-plus"></i> Create Account';
    }
}

function logout() {
    EventAPI.logout();
    currentUser = null;
    currentToken = null;
    Storage.remove('currentUser');
    Storage.remove('authToken');
    // ensure dropdown is hidden when logging out
    const navUser = document.getElementById('navUser');
    if (navUser) navUser.classList.remove('open');
    updateAuthUI();
    navigateTo('home');
    showToast('Logged out successfully', 'info');
}

// ============================================================
// AUTH HELPERS
// ============================================================
function togglePasswordVisibility(inputId) {
    const input = document.getElementById(inputId);
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    event.target.closest('button').innerHTML = isPassword
        ? '<i class="fas fa-eye-slash"></i>'
        : '<i class="fas fa-eye"></i>';
}

function selectRole(btn) {
    document.querySelectorAll('.role-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedRole = btn.dataset.role;
}

// ============================================================
// HOME PAGE
// ============================================================
async function loadHomeData() {
    await loadCategories();
    await loadHomeEvents();
}

async function loadCategories() {
    try {
        if (!categoriesLoaded) {
            categories = await EventAPI.getCategories();
            venues = await EventAPI.getVenues();
            categoriesLoaded = true;
            venuesLoaded = true;
        }
        renderCategoriesGrid();
        populateCategoryFilters();
    } catch (e) {
        console.error('Error loading categories:', e);
    }
}

const categoryIcons = {
    'Technical': '💻', 'Cultural': '🎭', 'Sports': '⚽',
    'Academic': '📚', 'Social': '🤝', 'Career': '💼'
};

function renderCategoriesGrid() {
    const grid = document.getElementById('categoriesGrid');
    if (!grid) return;
    grid.innerHTML = categories.map(cat => `
        <div class="category-card" onclick="filterByCategory('${cat.name}')" style="border-color: ${cat.color}20">
            <div class="cat-icon">${categoryIcons[cat.name] || '📌'}</div>
            <div class="cat-name" style="color: ${cat.color}">${cat.name}</div>
            <div style="font-size:0.75rem; color: var(--text-muted); margin-top:4px">${cat.description}</div>
        </div>
    `).join('');
}

function filterByCategory(catName) {
    navigateTo('events');
    setTimeout(() => {
        document.getElementById('categoryFilter').value = catName;
        filterEvents();
    }, 100);
}

async function loadHomeEvents() {
    const grid = document.getElementById('homeEventsGrid');
    if (!grid) return;
    grid.innerHTML = '<div class="loading-spinner"><i class="fas fa-spinner fa-spin"></i> Loading events...</div>';

    try {
        allEvents = await EventAPI.getEvents({ status: 'upcoming' });
        grid.innerHTML = allEvents.slice(0, 6).map(renderEventCard).join('');
    } catch (e) {
        grid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">⚠️</div><h3>Failed to load events</h3></div>';
    }
}

// ============================================================
// EVENTS PAGE
// ============================================================
async function loadEventsPage() {
    const grid = document.getElementById('eventsGrid');
    grid.innerHTML = '<div class="loading-spinner"><i class="fas fa-spinner fa-spin"></i> Loading events...</div>';

    try {
        allEvents = await EventAPI.getEvents();
        renderEventsGrid(allEvents);
        populateCategoryFilters();
    } catch (e) {
        grid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">⚠️</div><h3>Failed to load events</h3></div>';
    }
}

function populateCategoryFilters() {
    const sel = document.getElementById('categoryFilter');
    if (!sel) return;
    sel.innerHTML = '<option value="">All Categories</option>' +
        categories.map(c => `<option value="${c.name}">${c.name}</option>`).join('');
}

async function filterEvents() {
    const search = document.getElementById('searchInput')?.value || '';
    const category = document.getElementById('categoryFilter')?.value || '';
    const status = document.getElementById('statusFilter')?.value || '';

    const filtered = await EventAPI.getEvents({ search, category, status });
    renderEventsGrid(filtered);
}

function renderEventsGrid(events) {
    const grid = document.getElementById('eventsGrid');
    if (!grid) return;
    if (!events.length) {
        grid.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">🔍</div>
                <h3>No events found</h3>
                <p>Try adjusting your filters or check back later</p>
            </div>`;
        return;
    }
    grid.innerHTML = events.map(renderEventCard).join('');
}

function renderEventCard(event) {
    const fillPercent = Math.min(100, Math.round((event.current_participants / event.max_participants) * 100));
    const isFull = event.current_participants >= event.max_participants;
    const fillClass = fillPercent >= 80 ? 'danger' : '';

    return `
        <div class="event-card" onclick="openEventDetail(${event.id})">
            <div class="event-card-banner" style="background: linear-gradient(135deg, ${event.category_color}22, ${event.category_color}11)">
                <div class="event-status-badge status-${event.status}">${event.status}</div>
                <span style="font-size:3rem; opacity:0.3">${categoryIcons[event.category_name] || '📅'}</span>
            </div>
            <div class="event-card-body">
                <div class="event-category" style="color:${event.category_color}; border-color:${event.category_color}40; background:${event.category_color}15">
                    ${categoryIcons[event.category_name] || '📌'} ${event.category_name}
                </div>
                <div class="event-title">${event.title}</div>
                <div class="event-desc">${event.description}</div>
                <div class="event-meta">
                    <div class="event-meta-item"><i class="fas fa-calendar"></i> ${formatDate(event.event_date)}</div>
                    <div class="event-meta-item"><i class="fas fa-clock"></i> ${event.start_time} – ${event.end_time}</div>
                    <div class="event-meta-item"><i class="fas fa-map-marker-alt"></i> ${event.venue_name}</div>
                    <div class="event-meta-item"><i class="fas fa-user-tie"></i> ${event.organizer_name}</div>
                </div>
                <div class="event-card-footer">
                    <div class="event-seats">
                        <div>${event.current_participants}/${event.max_participants} participants</div>
                        <div class="seats-bar"><div class="seats-fill ${fillClass}" style="width:${fillPercent}%"></div></div>
                        ${isFull ? '<div style="color:var(--danger);font-size:0.75rem;margin-top:2px">Full</div>' : ''}
                    </div>
                    <div class="event-fee">${event.is_free ? '<span style="color:var(--success)">FREE</span>' : '₹' + event.fee}</div>
                </div>
            </div>
        </div>`;
}

// ============================================================
// EVENT DETAIL MODAL
// ============================================================
async function openEventDetail(id) {
    showModal('eventDetailModal');
    document.getElementById('eventDetailContent').innerHTML = '<div class="loading-spinner"><i class="fas fa-spinner fa-spin"></i> Loading...</div>';

    try {
        const event = await EventAPI.getEvent(id);
        const isRegistered = MOCK.myRegistrations.some(r => r.event_id === id && r.attendance_status !== 'cancelled');
        const fillPercent = Math.min(100, Math.round((event.current_participants / event.max_participants) * 100));
        const isFull = event.current_participants >= event.max_participants;
        const isLoggedIn = !!currentUser;
        const isStudent = currentUser?.role === 'student';

        let registerBtn = '';
        if (event.status === 'completed') {
            registerBtn = `<div class="badge status-completed" style="padding:10px 16px; display:block; text-align:center">Event Completed</div>`;
            if (isStudent) {
                registerBtn += `<button class="btn btn-outline btn-block" style="margin-top:8px" onclick="openFeedback(${event.id}); closeModal('eventDetailModal')"><i class="fas fa-star"></i> Leave Feedback</button>`;
            }
        } else if (!isLoggedIn) {
            registerBtn = `<button class="btn btn-primary btn-block" onclick="closeModal('eventDetailModal'); showModal('loginModal')"><i class="fas fa-sign-in-alt"></i> Login to Register</button>`;
        } else if (!isStudent) {
            registerBtn = `<div class="badge status-completed" style="padding:10px 16px; display:block; text-align:center">Not applicable for your role</div>`;
        } else if (isRegistered) {
            registerBtn = `
                <div class="form-success" style="display:block;text-align:center;margin-bottom:8px"><i class="fas fa-check-circle"></i> You are registered!</div>
                <button class="btn btn-danger btn-block" onclick="cancelRegistration(${event.id})"><i class="fas fa-times"></i> Cancel Registration</button>`;
        } else if (isFull) {
            registerBtn = `<button class="btn btn-outline btn-block" disabled style="opacity:0.5;cursor:not-allowed"><i class="fas fa-ban"></i> Event Full</button>`;
        } else {
            registerBtn = `<button class="btn btn-primary btn-block" onclick="registerForEvent(${event.id})"><i class="fas fa-ticket-alt"></i> Register Now ${event.is_free ? '(Free)' : '– ₹' + event.fee}</button>`;
        }

        const tags = event.tags ? event.tags.split(',').filter(Boolean) : [];

        document.getElementById('eventDetailContent').innerHTML = `
            <div class="event-detail">
                <div class="event-detail-main">
                    <div class="event-category" style="color:${event.category_color}; border-color:${event.category_color}40; background:${event.category_color}15; margin-bottom:16px">
                        ${categoryIcons[event.category_name] || '📌'} ${event.category_name}
                    </div>
                    <h1 class="event-detail-title">${event.title}</h1>
                    <p class="event-detail-desc">${event.description}</p>
                    
                    <div class="event-detail-meta">
                        <div class="detail-meta-item">
                            <div class="detail-meta-icon"><i class="fas fa-calendar"></i></div>
                            <div class="detail-meta-text"><strong>Date</strong><span>${formatDate(event.event_date)}</span></div>
                        </div>
                        <div class="detail-meta-item">
                            <div class="detail-meta-icon"><i class="fas fa-clock"></i></div>
                            <div class="detail-meta-text"><strong>Time</strong><span>${event.start_time} to ${event.end_time}</span></div>
                        </div>
                        <div class="detail-meta-item">
                            <div class="detail-meta-icon"><i class="fas fa-map-marker-alt"></i></div>
                            <div class="detail-meta-text"><strong>Venue</strong><span>${event.venue_name} – ${event.venue_location}</span></div>
                        </div>
                        <div class="detail-meta-item">
                            <div class="detail-meta-icon"><i class="fas fa-tools"></i></div>
                            <div class="detail-meta-text"><strong>Facilities</strong><span>${event.venue_facilities || 'N/A'}</span></div>
                        </div>
                        <div class="detail-meta-item">
                            <div class="detail-meta-icon"><i class="fas fa-user-tie"></i></div>
                            <div class="detail-meta-text"><strong>Organizer</strong><span>${event.organizer_name} (${event.organizer_dept})</span></div>
                        </div>
                        <div class="detail-meta-item">
                            <div class="detail-meta-icon"><i class="fas fa-calendar-check"></i></div>
                            <div class="detail-meta-text"><strong>Registration Deadline</strong><span>${formatDate(event.registration_deadline)}</span></div>
                        </div>
                        ${event.review_count > 0 ? `
                        <div class="detail-meta-item">
                            <div class="detail-meta-icon"><i class="fas fa-star"></i></div>
                            <div class="detail-meta-text"><strong>Rating</strong><span>${event.avg_rating.toFixed(1)} ★ (${event.review_count} reviews)</span></div>
                        </div>` : ''}
                    </div>

                    ${tags.length ? `<div class="event-tags">${tags.map(t => `<span class="event-tag">#${t.trim()}</span>`).join('')}</div>` : ''}
                </div>
                <div class="event-detail-sidebar">
                    <div class="detail-register-card">
                        <div class="detail-fee">${event.is_free ? '<span style="color:var(--success)">FREE</span>' : '₹' + event.fee}</div>
                        <div style="color:var(--text-muted);font-size:0.85rem">Registration Fee</div>
                        <div class="capacity-bar">
                            <div class="capacity-label">
                                <span>${event.current_participants} registered</span>
                                <span>${event.max_participants} max</span>
                            </div>
                            <div class="capacity-track">
                                <div class="capacity-fill" style="width:${fillPercent}%"></div>
                            </div>
                        </div>
                        <div style="margin-bottom:16px">
                            ${registerBtn}
                        </div>
                        <div style="font-size:0.8rem; color:var(--text-muted); text-align:center">
                            <i class="fas fa-shield-alt"></i> Secure registration
                        </div>
                    </div>
                    ${(currentUser?.role === 'admin') ? `
                    <div style="margin-top:16px">
                        <button class="btn btn-outline btn-block" onclick="viewRegistrations(${event.id}); closeModal('eventDetailModal')">
                            <i class="fas fa-users"></i> View Registrations
                        </button>
                    </div>` : ''}
                </div>
            </div>`;
    } catch (e) {
        document.getElementById('eventDetailContent').innerHTML = '<div class="empty-state"><div class="empty-state-icon">⚠️</div><h3>Failed to load event</h3></div>';
    }
}

// ============================================================
// REGISTRATION ACTIONS
// ============================================================
async function registerForEvent(eventId) {
    if (!currentUser) { showModal('loginModal'); return; }
    try {
        await EventAPI.register_event(eventId);
        showToast('Successfully registered! 🎉', 'success');

        // Refresh all events data for real-time updates
        allEvents = await EventAPI.getEvents();

        // Update admin dashboard if open
        const adminPage = document.getElementById('page-admin');
        if (adminPage && adminPage.classList.contains('active')) {
            await loadAdminDashboard();
        }

        // Update event detail modal
        await openEventDetail(eventId);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function cancelRegistration(eventId) {
    if (!confirm('Are you sure you want to cancel your registration?')) return;
    try {
        await EventAPI.cancelRegistration(eventId);
        showToast('Registration cancelled', 'info');

        // Refresh all events data for real-time updates
        allEvents = await EventAPI.getEvents();

        // Update admin dashboard if open
        const adminPage = document.getElementById('page-admin');
        if (adminPage && adminPage.classList.contains('active')) {
            await loadAdminDashboard();
        }

        // Update my events if open
        const myEventsPage = document.getElementById('page-my-events');
        if (myEventsPage && myEventsPage.classList.contains('active')) {
            await loadMyEvents();
        }

        // Update event detail modal
        await openEventDetail(eventId);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ============================================================
// MY EVENTS PAGE
// ============================================================
let myEventsRefreshInterval = null;

async function loadMyEvents() {
    const grid = document.getElementById('myEventsGrid');
    grid.innerHTML = '<div class="loading-spinner"><i class="fas fa-spinner fa-spin"></i> Loading...</div>';
    try {
        myRegistrations = await EventAPI.getMyRegistrations();
        renderMyEvents(activeTab);
        
        // Start auto-refresh while user is viewing this page
        startMyEventsAutoRefresh();
    } catch (e) {
        grid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">⚠️</div><h3>Failed to load</h3></div>';
    }
}

function startMyEventsAutoRefresh() {
    // Stop any existing interval
    if (myEventsRefreshInterval) clearInterval(myEventsRefreshInterval);
    
    // Refresh every 5 seconds when user is on My Events page
    myEventsRefreshInterval = setInterval(async () => {
        const pageEl = document.getElementById('page-my-events');
        if (pageEl && pageEl.classList.contains('active')) {
            try {
                const updated = await EventAPI.getMyRegistrations();
                // Check if anything changed (attendance_status or certificate_issued)
                let changed = false;
                if (updated.length === myRegistrations.length) {
                    for (let i = 0; i < updated.length; i++) {
                        if (updated[i].attendance_status !== myRegistrations[i].attendance_status ||
                            updated[i].certificate_issued !== myRegistrations[i].certificate_issued) {
                            changed = true;
                            break;
                        }
                    }
                } else {
                    changed = true;
                }
                
                if (changed) {
                    myRegistrations = updated;
                    renderMyEvents(activeTab);
                    showToast('Your registrations updated! 🔄', 'info');
                }
            } catch (e) {
                // Silent fail on auto-refresh
            }
        } else {
            // Stop refresh if user navigated away
            if (myEventsRefreshInterval) {
                clearInterval(myEventsRefreshInterval);
                myEventsRefreshInterval = null;
            }
        }
    }, 5000); // 5 second interval
}

function showTab(tab) {
    activeTab = tab;
    document.querySelectorAll('.my-events-tabs .tab-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    renderMyEvents(tab);
}

function renderMyEvents(tab) {
    const grid = document.getElementById('myEventsGrid');
    let events = myRegistrations;

    if (tab === 'registered') events = myRegistrations.filter(r => r.attendance_status === 'registered');
    else if (tab === 'attended') events = myRegistrations.filter(r => r.attendance_status === 'attended');
    else if (tab === 'highlights') {
        const upcoming = myRegistrations
            .filter(r => r.attendance_status === 'registered')
            .sort((a, b) => new Date(a.event_date) - new Date(b.event_date));

        const attendedCount = myRegistrations.filter(r => r.attendance_status === 'attended').length;
        const nextEvent = upcoming[0] || null;
        const toDate = nextEvent ? new Date(nextEvent.event_date) : null;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        let daysLeft = null;
        if (toDate) {
            toDate.setHours(0, 0, 0, 0);
            daysLeft = Math.max(0, Math.ceil((toDate - today) / (1000 * 60 * 60 * 24)));
        }

        grid.innerHTML = `
            <div class="stats-grid" style="margin-bottom:16px">
                <div class="stat-card">
                    <i class="fas fa-calendar-check stat-card-icon"></i>
                    <div class="stat-card-value">${myRegistrations.length}</div>
                    <div class="stat-card-label">Total Registrations</div>
                </div>
                <div class="stat-card">
                    <i class="fas fa-check-circle stat-card-icon"></i>
                    <div class="stat-card-value">${attendedCount}</div>
                    <div class="stat-card-label">Events Attended</div>
                </div>
                <div class="stat-card">
                    <i class="fas fa-hourglass-half stat-card-icon"></i>
                    <div class="stat-card-value">${upcoming.length}</div>
                    <div class="stat-card-label">Upcoming Events</div>
                </div>
            </div>

            <div class="my-event-card" style="border-left: 4px solid var(--primary)">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                    <h3 style="margin:0">Your Next Event Spotlight</h3>
                    <span class="event-category" style="padding:4px 10px">${nextEvent ? `${daysLeft} day${daysLeft === 1 ? '' : 's'} left` : 'No upcoming event'}</span>
                </div>
                ${nextEvent ? `
                    <p style="margin:10px 0 0 0; color:var(--text-muted)"><strong>${nextEvent.event_title}</strong></p>
                    <p style="margin:6px 0 0 0; color:var(--text-muted)">
                        <i class="fas fa-calendar"></i> ${formatDate(nextEvent.event_date)}
                        &nbsp;•&nbsp;
                        <i class="fas fa-clock"></i> ${nextEvent.start_time}
                    </p>
                    <p style="margin:6px 0 0 0; color:var(--text-muted)"><i class="fas fa-map-marker-alt"></i> ${nextEvent.venue_name}</p>
                    <div style="margin-top:14px">
                        <button class="btn btn-primary btn-sm" onclick="navigateTo('events')">
                            Discover More Events
                        </button>
                    </div>
                ` : `
                    <p style="margin:10px 0 0 0; color:var(--text-muted)">Register for an event to unlock your personalized spotlight.</p>
                    <div style="margin-top:14px">
                        <button class="btn btn-primary btn-sm" onclick="navigateTo('events')">
                            Browse Events
                        </button>
                    </div>
                `}
            </div>`;
        return;
    }

    if (!events.length) {
        grid.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📅</div>
                <h3>No ${tab} events</h3>
                <p>${tab === 'registered' ? 'Browse events and register for some!' : 
                     'Events you attend will appear here'}</p>
                ${tab === 'registered' ? `<button class="btn btn-primary" style="margin-top:16px" onclick="navigateTo('events')">Browse Events</button>` : ''}
            </div>`;
        return;
    }

    grid.innerHTML = `
        <div style="margin-bottom:16px; display:flex; justify-content:space-between; align-items:center">
            <h2 style="margin:0">Your ${tab.charAt(0).toUpperCase() + tab.slice(1)} Events</h2>
            <button class="btn btn-sm btn-outline" onclick="loadMyEvents()" title="Refresh data"><i class="fas fa-sync-alt"></i> Refresh</button>
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(280px, 1fr)); gap:16px; margin-top:16px">
            ${events.map(reg => `
            <div class="my-event-card">
                                <span class="my-event-status ${reg.attendance_status === 'attended' ? 'status-upcoming' : 'status-' + reg.event_status}"
                      style="background: var(--bg-card2); border: 1px solid var(--border-light)">
                                        ${reg.attendance_status === 'attended' ? '✅ Attended' :
                      reg.attendance_status === 'cancelled' ? '❌ Cancelled' : '🎟 Registered'}
                </span>
                <div class="event-title" style="font-size:1rem; margin-bottom:8px">${reg.event_title}</div>
                <div class="event-meta-item" style="margin-bottom:6px"><i class="fas fa-calendar" style="color:var(--primary)"></i> ${formatDate(reg.event_date)}</div>
                <div class="event-meta-item" style="margin-bottom:6px"><i class="fas fa-clock" style="color:var(--primary)"></i> ${reg.start_time}</div>
                <div class="event-meta-item" style="margin-bottom:12px"><i class="fas fa-map-marker-alt" style="color:var(--primary)"></i> ${reg.venue_name}</div>
                <div class="event-card-footer" style="margin-top:12px; padding-top:12px; border-top:1px solid var(--border-light)">
                    <span class="event-category" style="color:${reg.category_color}; border-color:${reg.category_color}40; background:${reg.category_color}15; padding:3px 10px; border-radius:50px; font-size:0.75rem; border:1px solid">
                        ${reg.category_name}
                    </span>
                    ${reg.attendance_status === 'registered' ? `
                    <button class="btn btn-danger btn-sm" onclick="cancelRegistration(${reg.event_id}); setTimeout(loadMyEvents, 500)">Cancel</button>` : ''}
                    ${reg.attendance_status === 'attended' ? `
                    <button class="btn btn-outline btn-sm" onclick="openFeedback(${reg.event_id})">⭐ Rate</button>` : ''}
                </div>
            </div>`).join('')}
        </div>`;
}

// ============================================================
// ADMIN DASHBOARD
// ============================================================
async function loadAdminDashboard() {
    await loadAdminStats();
    await loadAdminEventsTable();
}

async function loadAdminStats() {
    const grid = document.getElementById('adminStatsGrid');
    try {
        const stats = await EventAPI.getAdminStats();
        grid.innerHTML = `
            <div class="stat-card">
                <i class="fas fa-calendar stat-card-icon"></i>
                <div class="stat-card-value">${stats.total_events}</div>
                <div class="stat-card-label">Total Events</div>
            </div>
            <div class="stat-card">
                <i class="fas fa-rocket stat-card-icon"></i>
                <div class="stat-card-value">${stats.upcoming_events}</div>
                <div class="stat-card-label">Upcoming Events</div>
            </div>
            <div class="stat-card">
                <i class="fas fa-users stat-card-icon"></i>
                <div class="stat-card-value">${stats.total_students}</div>
                <div class="stat-card-label">Registered Students</div>
            </div>
            <div class="stat-card">
                <i class="fas fa-ticket-alt stat-card-icon"></i>
                <div class="stat-card-value">${stats.total_registrations}</div>
                <div class="stat-card-label">Total Registrations</div>
            </div>`;
    } catch (e) {
        grid.innerHTML = '<div class="empty-state"><p>Failed to load stats</p></div>';
    }
}

async function loadAdminEventsTable() {
    const tableDiv = document.getElementById('adminEventsTable');
    try {
        const events = await EventAPI.getEvents();
        tableDiv.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>#</th>
                        <th>Event Title</th>
                        <th>Category</th>
                        <th>Date</th>
                        <th>Venue</th>
                        <th>Participants</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${events.map((e, i) => `
                    <tr>
                        <td>${i + 1}</td>
                        <td><strong>${e.title}</strong></td>
                        <td><span class="badge" style="background:${e.category_color}20; color:${e.category_color}">${e.category_name}</span></td>
                        <td>${formatDate(e.event_date)}</td>
                        <td>${e.venue_name}</td>
                        <td>${e.current_participants}/${e.max_participants}</td>
                        <td><span class="badge status-${e.status}">${e.status}</span></td>
                        <td>
                            <div style="display:flex; gap:6px">
                                <button class="btn btn-sm btn-outline" onclick="viewRegistrations(${e.id})"><i class="fas fa-users"></i></button>
                                <button class="btn btn-sm btn-danger" onclick="deleteEvent(${e.id})"><i class="fas fa-trash"></i></button>
                            </div>
                        </td>
                    </tr>`).join('')}
                </tbody>
            </table>`;
    } catch (e) {
        tableDiv.innerHTML = '<div class="empty-state"><p>Failed to load events table</p></div>';
    }
}

async function loadOrganizerPanel() {
    const div = document.getElementById('organizerEventsTable');
    try {
        // request only our events from server; mock fallback will still return all and we filter below
        let events = await EventAPI.getEvents(currentUser && currentUser.role === 'organizer' ? { organizer_id: currentUser.id } : {});
        // filter again in case offline or backend didn't support filter
        if (currentUser && currentUser.role === 'organizer') {
            events = events.filter(e => e.organizer_id === currentUser.id || e.organizer_name === currentUser.full_name);
        }
        div.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>#</th><th>Event Title</th><th>Date</th><th>Registrations</th><th>Status</th><th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${events.map((e, i) => `
                    <tr>
                        <td>${i + 1}</td>
                        <td><strong>${e.title}</strong></td>
                        <td>${formatDate(e.event_date)}</td>
                        <td><span class="badge">${e.current_participants}/${e.max_participants}</span></td>
                        <td><span class="badge status-${e.status}">${e.status}</span></td>
                        <td>
                            <button class="btn btn-sm btn-outline" onclick="viewRegistrations(${e.id})"><i class="fas fa-users"></i> Attendees</button>
                        </td>
                    </tr>`).join('')}
                </tbody>
            </table>`;
    } catch (e) {
        div.innerHTML = '<div class="empty-state"><p>Failed to load events</p></div>';
    }
}

// ============================================================
// CREATE EVENT
// ============================================================
async function handleCreateEvent() {
    const errEl = document.getElementById('createEventError');
    const successEl = document.getElementById('createEventSuccess');
    const btn = event?.target || document.querySelector('#createEventModal .btn-primary');
    errEl.style.display = 'none';
    successEl.style.display = 'none';

    const catVal = document.getElementById('evCategory').value.trim();
    const venueVal = document.getElementById('evVenue').value.trim();

    const data = {
        title: document.getElementById('evTitle').value.trim(),
        description: document.getElementById('evDesc').value.trim(),
        category_id: catVal ? parseInt(catVal) : null,
        venue_id: venueVal ? parseInt(venueVal) : null,
        event_date: document.getElementById('evDate').value,
        start_time: document.getElementById('evStartTime').value,
        end_time: document.getElementById('evEndTime').value,
        max_participants: parseInt(document.getElementById('evMaxPart').value) || 0,
        registration_deadline: document.getElementById('evDeadline').value,
        fee: parseFloat(document.getElementById('evFee').value) || 0,
        is_free: (parseFloat(document.getElementById('evFee').value) || 0) === 0,
        tags: document.getElementById('evTags').value.trim(),
        status: 'upcoming'
    };

    // Validate all required fields
    if (!data.title) {
        errEl.textContent = 'Event title is required';
        errEl.style.display = 'block';
        return;
    }
    if (!data.description) {
        errEl.textContent = 'Event description is required';
        errEl.style.display = 'block';
        return;
    }
    if (!data.category_id) {
        errEl.textContent = 'Please select a category';
        errEl.style.display = 'block';
        return;
    }
    if (!data.venue_id) {
        errEl.textContent = 'Please select a venue';
        errEl.style.display = 'block';
        return;
    }
    if (!data.event_date) {
        errEl.textContent = 'Event date is required';
        errEl.style.display = 'block';
        return;
    }
    if (!data.registration_deadline) {
        errEl.textContent = 'Registration deadline is required';
        errEl.style.display = 'block';
        return;
    }
    if (!data.start_time) {
        errEl.textContent = 'Start time is required';
        errEl.style.display = 'block';
        return;
    }
    if (!data.end_time) {
        errEl.textContent = 'End time is required';
        errEl.style.display = 'block';
        return;
    }
    if (!data.max_participants || data.max_participants <= 0) {
        errEl.textContent = 'Max participants must be greater than 0';
        errEl.style.display = 'block';
        return;
    }

    if (data.start_time >= data.end_time) {
        errEl.textContent = 'End time must be after start time';
        errEl.style.display = 'block';
        return;
    }

    if (data.registration_deadline > data.event_date) {
        errEl.textContent = 'Registration deadline must be on or before event date';
        errEl.style.display = 'block';
        return;
    }

    try {
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating...';
        }

        await EventAPI.createEvent(data);
        successEl.textContent = 'Event created successfully!';
        successEl.style.display = 'block';
        showToast('Event created successfully! 🎉', 'success');

        // Reset form fields after successful creation
        ['evTitle', 'evDesc', 'evCategory', 'evVenue', 'evDate', 'evStartTime', 'evEndTime', 'evMaxPart', 'evDeadline', 'evFee', 'evTags']
            .forEach(id => {
                const el = document.getElementById(id);
                if (!el) return;
                if (id === 'evMaxPart') el.value = '100';
                else if (id === 'evFee') el.value = '0';
                else el.value = '';
            });

        setTimeout(async () => {
            closeModal('createEventModal');

            // Refresh from backend so newly created events appear immediately across dashboards.
            try {
                allEvents = await EventAPI.getEvents();
            } catch (e) {
                console.warn('Failed to refresh events after creation:', e);
            }

            if (currentUser.role === 'admin') await loadAdminDashboard();
            else if (currentUser.role === 'organizer') await loadOrganizerPanel();

            if (document.getElementById('page-events')?.classList.contains('active')) {
                renderEventsGrid(allEvents);
            }
            if (document.getElementById('page-home')?.classList.contains('active')) {
                await loadHomeEvents();
            }
        }, 700);
    } catch (err) {
        errEl.textContent = err.message || 'Failed to create event. Please check all fields and try again.';
        errEl.style.display = 'block';
        console.error('Create event error:', err);
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-plus"></i> Create Event';
        }
    }
}

// Load venues/categories when create event modal opens
async function prepareCreateEventModal() {
    const catSel = document.getElementById('evCategory');
    const venueSel = document.getElementById('evVenue');

    // Always ensure categories and venues are loaded
    if (!categoriesLoaded) {
        try {
            categories = await EventAPI.getCategories();
            venues = await EventAPI.getVenues();
            categoriesLoaded = true;
            venuesLoaded = true;
        } catch (err) {
            console.error('Failed to load categories/venues:', err);
        }
    }

    // Populate categories dropdown
    if (categories && categories.length > 0) {
        catSel.innerHTML = '<option value="">Select Category</option>' +
            categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    } else {
        catSel.innerHTML = '<option value="">No categories available</option>';
    }

    // Populate venues dropdown
    if (venues && venues.length > 0) {
        venueSel.innerHTML = '<option value="">Select Venue</option>' +
            venues.map(v => `<option value="${v.id}">${v.name} (Cap: ${v.capacity})</option>`).join('');
    } else {
        venueSel.innerHTML = '<option value="">No venues available</option>';
    }
}

// ============================================================
// DELETE EVENT
// ============================================================
async function deleteEvent(id) {
    if (!confirm('Are you sure you want to delete this event? This cannot be undone.')) return;
    try {
        await EventAPI.deleteEvent(id);
        showToast('Event deleted successfully', 'info');
        loadAdminDashboard();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ============================================================
// VIEW REGISTRATIONS (Admin)
// ============================================================
async function viewRegistrations(eventId) {
    showModal('registrationsModal');
    document.getElementById('registrationsModal').setAttribute('data-event-id', eventId);
    document.getElementById('registrationsContent').innerHTML = '<div class="loading-spinner"><i class="fas fa-spinner fa-spin"></i> Loading registrations...</div>';

    try {
        const regs = await EventAPI.getEventRegistrations(eventId);
        const event = allEvents.find(e => e.id === eventId) || MOCK.events.find(e => e.id === eventId);

        document.getElementById('registrationsContent').innerHTML = `
            <div style="margin-bottom:20px">
                <h3>${event?.title || 'Event'}</h3>
                <p style="color:var(--text-muted)">${regs.length} registrations</p>
            </div>
            <div class="admin-table-wrapper">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>#</th><th>Student ID</th><th>Name</th><th>Email</th>
                            <th>Dept</th><th>Year</th><th>Status</th><th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${regs.map((r, i) => `
                        <tr>
                            <td>${i + 1}</td>
                            <td><code>${r.student_id}</code></td>
                            <td><strong>${r.student_name || r.full_name || 'Unknown'}</strong></td>
                            <td>${r.email}</td>
                            <td>${r.department || 'N/A'}</td>
                            <td>${r.year ? 'Year ' + r.year : 'N/A'}</td>
                            <td>
                                <span class="badge ${r.attendance_status === 'attended' ? 'status-upcoming' : r.attendance_status === 'absent' ? 'status-cancelled' : ''}">
                                    ${r.attendance_status}
                                </span>
                            </td>
                            <td>
                                <div style="display:flex;gap:4px;flex-wrap:wrap">
                                    <button class="btn btn-sm btn-success" onclick="markAttendance(${r.id},'attended')" title="Mark Present">✅</button>
                                    <button class="btn btn-sm btn-danger" onclick="markAttendance(${r.id},'absent')" title="Mark Absent">❌</button>
                                </div>
                            </td>
                        </tr>`).join('')}
                    </tbody>
                </table>
            </div>
            <div style="margin-top:16px; text-align:right">
                <button class="btn btn-outline" onclick="exportRegistrations()"><i class="fas fa-download"></i> Export CSV</button>
            </div>`;
    } catch (e) {
        document.getElementById('registrationsContent').innerHTML = '<div class="empty-state"><p>Failed to load registrations</p></div>';
    }
}

async function markAttendance(regId, status) {
    try {
        await EventAPI.updateAttendance(regId, status);
        
        // Show success message
        if (status === 'attended') {
            showToast(`✅ Attendance marked as attended`, 'success');
        } else if (status === 'absent') {
            showToast(`❌ Marked as absent`, 'success');
        } else {
            showToast(`Attendance marked as ${status}`, 'success');
        }

        // Update in both mock collections for offline support
        for (let registration of MOCK.allRegistrations) {
            if (registration.id === regId) {
                registration.attendance_status = status;
                break;
            }
        }

        for (let registration of MOCK.myRegistrations) {
            if (registration.id === regId) {
                registration.attendance_status = status;
                break;
            }
        }

        // Refresh the registrations modal immediately
        const modal = document.getElementById('registrationsModal');
        if (modal && modal.classList.contains('active')) {
            const eventId = parseInt(modal.getAttribute('data-event-id') || '0');
            if (eventId > 0) {
                // Small delay to allow backend to finish update
                setTimeout(() => viewRegistrations(eventId), 300);
            }
        }
        
        // Also trigger refresh of events
        allEvents = await EventAPI.getEvents();
        
    } catch (e) {
        showToast(e.message || 'Failed to update attendance', 'error');
    }
}

function exportRegistrations() {
    showToast('CSV export functionality requires backend connection', 'info');
}

// ============================================================
// FEEDBACK
// ============================================================
function openFeedback(eventId) {
    document.getElementById('feedbackEventId').value = eventId;
    document.getElementById('feedbackRating').value = 0;
    document.getElementById('feedbackComment').value = '';
    document.querySelectorAll('.star').forEach(s => s.classList.remove('active'));
    showModal('feedbackModal');
}

function setupStarRating() {
    document.querySelectorAll('.star').forEach(star => {
        star.addEventListener('click', () => {
            const val = parseInt(star.dataset.val);
            document.getElementById('feedbackRating').value = val;
            document.querySelectorAll('.star').forEach((s, i) => {
                s.classList.toggle('active', i < val);
            });
        });
    });
}

async function submitFeedback() {
    const eventId = parseInt(document.getElementById('feedbackEventId').value);
    const rating = parseInt(document.getElementById('feedbackRating').value);
    const comment = document.getElementById('feedbackComment').value;

    if (!rating) { showToast('Please select a rating', 'error'); return; }

    try {
        await EventAPI.submitFeedback(eventId, rating, comment);
        showToast('Feedback submitted! Thank you 🌟', 'success');
        closeModal('feedbackModal');
    } catch (e) {
        showToast('Failed to submit feedback', 'error');
    }
}

// ============================================================
// MODAL HELPERS
// ============================================================
function showModal(id) {
    const modal = document.getElementById(id);
    modal.classList.add('active');

    // Reset form states when opening modals
    if (id === 'loginModal') {
        document.getElementById('loginError').style.display = 'none';
        document.getElementById('loginUsername').value = '';
        document.getElementById('loginPassword').value = '';
        // Reset role to student
        document.querySelectorAll('.role-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelector('[data-role="student"]').classList.add('active');
        selectedRole = 'student';
    }
    if (id === 'registerModal') {
        document.getElementById('registerError').style.display = 'none';
        document.getElementById('registerSuccess').style.display = 'none';
    }

    if (id === 'createEventModal') {
        // Prepare the modal: populate dropdowns
        prepareCreateEventModal().catch(err => {
            console.error('Error preparing create event modal:', err);
        });
    }
    document.body.style.overflow = 'hidden';
}

function closeModal(id) {
    document.getElementById(id).classList.remove('active');
    document.body.style.overflow = '';
}

function switchModal(closeId, openId) {
    closeModal(closeId);
    setTimeout(() => showModal(openId), 200);
}

// Close modal on Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal.active').forEach(m => closeModal(m.id));
    }
});

// ============================================================
// TOAST NOTIFICATION
// ============================================================
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    setTimeout(() => toast.classList.remove('show'), 3500);
}

// ============================================================
// UTILITY HELPERS
// ============================================================
function formatDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}

function escapeHtml(text) {
    return String(text || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
