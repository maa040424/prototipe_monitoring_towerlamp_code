// ========================================
// TLTS Dashboard - JavaScript Application
// Real-time monitoring with Socket.IO
// ========================================

// Global Variables
let socket;
let tlData = {};
let hmData = {};
let schedules = [];
let clientOverride = false;
let lastRefreshTime = 0;
const REFRESH_COOLDOWN = 5000; // 5 seconds

// ========================================
// Initialization
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    initSocketIO();
    initEventListeners();
    animateCardsOnLoad();
});

// ========================================
// Socket.IO Setup
// ========================================
function initSocketIO() {
    socket = io();

    socket.on('connect', () => {
        console.log('✅ Connected to server');
        updateSerialStatus('Socket.IO connected', 'success');
    });

    socket.on('disconnect', () => {
        console.log('❌ Disconnected from server');
        updateSerialStatus('Socket.IO disconnected', 'danger');
    });

    // Listen for TL updates
    socket.on('tl_update', (data) => {
        console.log('📊 TL Update received:', data);
        updateTLData(data);
    });

    // Listen for HM updates
    socket.on('hm_update', (data) => {
        console.log('⚠️ HM Update received:', data);
        updateHMData(data);
    });

    // Listen for schedule updates
    socket.on('schedule_update', (data) => {
        console.log('📅 Schedule Update received:', data);
        schedules = data;
        renderSchedules();
    });

    // Listen for RX status
    socket.on('rx_status', (data) => {
        console.log('📡 RX Status:', data);
        document.getElementById('refreshStatus').textContent = data.message || '';
    });

    // Listen for serial status
    socket.on('serial_status', (data) => {
        console.log('🔌 Serial Status:', data);
        updateSerialStatus(data.message, data.status);
    });

    // Request initial data
    socket.emit('get_schedules');
}

// ========================================
// Event Listeners
// ========================================
function initEventListeners() {
    // Search functionality
    document.getElementById('searchTL').addEventListener('input', (e) => {
        searchTL(e.target.value);
    });

    // Refresh RX button
    document.getElementById('refreshRxBtn').addEventListener('click', refreshRX);

    // Dummy data toggle (server-side)
    document.getElementById('toggleDummy').addEventListener('change', (e) => {
        toggleDummyData(e.target.checked);
    });

    // Client override toggle
    document.getElementById('toggleClientOverride').addEventListener('change', (e) => {
        clientOverride = e.target.checked;
        renderTLCards();
        renderHMCards();
    });

    // Serial port controls
    document.getElementById('openPortBtn').addEventListener('click', openSerialPort);
    document.getElementById('closePortBtn').addEventListener('click', closeSerialPort);

    // Schedule creation
    document.getElementById('submitScheduleBtn').addEventListener('click', createSchedule);

    // Schedule update
    document.getElementById('updateScheduleBtn').addEventListener('click', updateSchedule);

    // TL dropdown change handlers for auto-fill
    document.getElementById('scheduleTlId').addEventListener('change', function (e) {
        const selectedOption = e.target.selectedOptions[0];
        const tlName = selectedOption?.dataset.name || '';
        document.getElementById('scheduleTlName').value = tlName;
    });

    document.getElementById('editScheduleTlId').addEventListener('change', function (e) {
        const selectedOption = e.target.selectedOptions[0];
        const tlName = selectedOption?.dataset.name || '';
        document.getElementById('editScheduleTlName').value = tlName;
    });

    // Modal open event listeners to populate dropdowns
    const createModal = document.getElementById('createScheduleModal');
    if (createModal) {
        createModal.addEventListener('shown.bs.modal', function () {
            populateTLDropdown('scheduleTlId');
        });
    }

    const editModal = document.getElementById('editScheduleModal');
    if (editModal) {
        editModal.addEventListener('shown.bs.modal', function () {
            populateTLDropdown('editScheduleTlId');
        });
    }
}

// ========================================
// Helper Functions
// ========================================
// Populate TL dropdown with registered TLs
function populateTLDropdown(selectId) {
    const selectEl = document.getElementById(selectId);
    if (!selectEl) return;

    // Clear existing options except first
    selectEl.innerHTML = '<option value="">Pilih TL...</option>';

    // Populate with registered TLs
    Object.values(tlData).forEach(tl => {
        const option = document.createElement('option');
        option.value = tl.id;
        option.textContent = `${tl.id} - ${tl.name}`;
        option.dataset.name = tl.name;
        selectEl.appendChild(option);
    });
}

// ========================================
// TL Data Management
// ========================================
function updateTLData(data) {
    if (Array.isArray(data)) {
        // Batch update
        data.forEach(tl => {
            tlData[tl.id] = tl;
        });
    } else {
        // Single update
        tlData[data.id] = data;
    }
    renderTLCards();
}

function renderTLCards() {
    const container = document.getElementById('tlCards');
    const filteredData = Object.values(tlData).filter(tl => {
        if (clientOverride && tl.isDummy) return false;
        return true;
    });

    if (filteredData.length === 0) {
        container.innerHTML = '<div class="col-12 text-center text-muted"><em>Tidak ada data TL</em></div>';
        return;
    }

    container.innerHTML = filteredData.map(tl => createTLCard(tl)).join('');
}

function createTLCard(tl) {
    const levelClass = `level-${tl.level || 0}`;
    const statusClass = tl.status === 'ON' ? 'status-on' : 'status-off';
    const gpsButton = tl.gps ? `
        <a href="https://www.google.com/maps?q=${tl.gps}" target="_blank" class="btn btn-sm btn-gradient-info mt-2">
            <i class="bi bi-geo-alt-fill"></i> Map
        </a>
    ` : '';

    return `
        <div class="col">
            <div class="item-card ${levelClass}">
                <h5 class="card-title">${tl.name || tl.id}</h5>
                <p class="card-text">
                    <strong>ID:</strong> ${tl.id}<br>
                    <strong>Status:</strong> <span class="${statusClass}">${tl.status || 'N/A'}</span><br>
                    <strong>Fuel:</strong> ${tl.fuel || 'N/A'}<br>
                    ${tl.hm ? `<strong>HM:</strong> ${formatHMTime(tl.hm)}<br>` : ''}
                    ${tl.gps ? `<strong>GPS:</strong> ${tl.gps}` : ''}
                </p>
                ${gpsButton}
                ${tl.isDummy ? '<span class="badge bg-secondary mt-2">Dummy</span>' : ''}
            </div>
        </div>
    `;
}

// ========================================
// HM Data Management
// ========================================
function updateHMData(data) {
    if (Array.isArray(data)) {
        data.forEach(hm => {
            hmData[hm.id] = hm;
        });
    } else {
        hmData[data.id] = data;
    }
    renderHMCards();
}

function renderHMCards() {
    const container = document.getElementById('hmCards');
    const filteredData = Object.values(hmData).filter(hm => {
        if (clientOverride && hm.isDummy) return false;
        return true;
    });

    if (filteredData.length === 0) {
        container.innerHTML = '<div class="col-12 text-center text-muted"><em>Tidak ada data HM prioritas</em></div>';
        return;
    }

    container.innerHTML = filteredData.map(hm => createHMCard(hm)).join('');
}

function createHMCard(hm) {
    const levelClass = `level-${hm.level || 0}`;
    const hmClass = hm.hm > 5000 ? 'hm-danger' : hm.hm > 4000 ? 'hm-warning' : '';
    const gpsButton = hm.gps ? `
        <a href="https://www.google.com/maps?q=${hm.gps}" target="_blank" class="btn btn-sm btn-gradient-info mt-2">
            <i class="bi bi-geo-alt-fill"></i> Map
        </a>
    ` : '';

    const maintenanceAlert = hm.hm > 5000 ? `
        <div class="alert alert-danger py-1 px-2 mt-2 mb-0" role="alert">
            <small><i class="bi bi-exclamation-triangle-fill"></i> Perlu Maintenance!</small>
        </div>
    ` : '';

    return `
        <div class="col">
            <div class="item-card ${levelClass}">
                <h5 class="card-title">${hm.name || hm.id}</h5>
                <p class="card-text">
                    <strong>ID:</strong> ${hm.id}<br>
                    <strong>Status:</strong> <span class="${hm.status === 'ON' ? 'status-on' : 'status-off'}">${hm.status || 'N/A'}</span><br>
                    <strong class="${hmClass}">HM:</strong> <span class="${hmClass}">${formatHMTime(hm.hm)}</span><br>
                    <strong>Fuel:</strong> ${hm.fuel || 'N/A'}<br>
                    ${hm.gps ? `<strong>GPS:</strong> ${hm.gps}` : ''}
                </p>
                ${gpsButton}
                ${maintenanceAlert}
                ${hm.isDummy ? '<span class="badge bg-secondary mt-2">Dummy</span>' : ''}
            </div>
        </div>
    `;
}

// ========================================
// Utility Functions
// ========================================
function formatHMTime(seconds) {
    if (!seconds || seconds === 0) return '0 jam 0 menit 0 detik';

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    return `${hours} jam ${minutes} menit ${secs} detik`;
}

function parseGPS(gpsString) {
    // Parse GPS string and return coordinates object
    // Expected format: "lat,lng" or similar
    if (!gpsString) return null;

    const parts = gpsString.split(',');
    if (parts.length === 2) {
        return {
            lat: parseFloat(parts[0].trim()),
            lng: parseFloat(parts[1].trim())
        };
    }
    return null;
}

// ========================================
// Search/Filter
// ========================================
function searchTL(query) {
    const cards = document.querySelectorAll('#tlCards .item-card, #hmCards .item-card');
    const lowerQuery = query.toLowerCase();

    cards.forEach(card => {
        const text = card.textContent.toLowerCase();
        const col = card.parentElement;

        if (text.includes(lowerQuery)) {
            col.style.display = '';
        } else {
            col.style.display = 'none';
        }
    });
}

// ========================================
// Dummy Data Toggle
// ========================================
function toggleDummyData(enabled) {
    fetch('/api/dummy/toggle', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ enabled })
    })
        .then(response => response.json())
        .then(data => {
            console.log('Dummy mode:', data);
            showAlert('scheduleAlerts', data.message, 'info');
        })
        .catch(error => {
            console.error('Error toggling dummy:', error);
            showAlert('scheduleAlerts', 'Gagal mengubah mode dummy', 'danger');
        });
}

// ========================================
// Serial Port Controls
// ========================================
function openSerialPort() {
    const portName = document.getElementById('serialPortName').value.trim();

    if (!portName) {
        showAlert('scheduleAlerts', 'Masukkan nama port terlebih dahulu', 'warning');
        return;
    }

    fetch('/api/serial/open', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ port: portName })
    })
        .then(response => response.json())
        .then(data => {
            updateSerialStatus(data.message, data.success ? 'success' : 'danger');
        })
        .catch(error => {
            console.error('Error opening port:', error);
            updateSerialStatus('Gagal membuka port', 'danger');
        });
}

function closeSerialPort() {
    fetch('/api/serial/close', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        }
    })
        .then(response => response.json())
        .then(data => {
            updateSerialStatus(data.message, data.success ? 'success' : 'danger');
        })
        .catch(error => {
            console.error('Error closing port:', error);
            updateSerialStatus('Gagal menutup port', 'danger');
        });
}

function updateSerialStatus(message, type) {
    const statusEl = document.getElementById('serialStatus');
    statusEl.textContent = message;
    statusEl.className = `text-${type}`;
}

// ========================================
// Refresh RX
// ========================================
function refreshRX() {
    const now = Date.now();
    const timeLeft = REFRESH_COOLDOWN - (now - lastRefreshTime);

    if (timeLeft > 0) {
        const secondsLeft = Math.ceil(timeLeft / 1000);
        document.getElementById('refreshStatus').textContent = `Tunggu ${secondsLeft} detik...`;
        return;
    }

    lastRefreshTime = now;
    socket.emit('refresh_rx');

    const btn = document.getElementById('refreshRxBtn');
    btn.disabled = true;
    btn.innerHTML = '<i class="bi bi-arrow-clockwise"></i> Refreshing...';

    setTimeout(() => {
        btn.disabled = false;
        btn.innerHTML = '<i class="bi bi-arrow-clockwise"></i> Refresh RX';
    }, REFRESH_COOLDOWN);
}

// ========================================
// Schedule Management
// ========================================
function createSchedule() {
    const formData = {
        tl_id: document.getElementById('scheduleTlId').value,
        tl_name: document.getElementById('scheduleTlName').value,
        person: document.getElementById('schedulePerson').value,
        start_date: document.getElementById('scheduleStartDate').value,
        end_date: document.getElementById('scheduleEndDate').value,
        reason: document.getElementById('scheduleReason').value
    };

    // Validation
    if (!formData.tl_id || !formData.tl_name || !formData.person ||
        !formData.start_date || !formData.end_date || !formData.reason) {
        showAlert('scheduleAlerts', 'Semua field harus diisi!', 'warning');
        return;
    }

    socket.emit('create_schedule', formData);

    // Close modal and reset form
    const modal = bootstrap.Modal.getInstance(document.getElementById('createScheduleModal'));
    modal.hide();
    document.getElementById('createScheduleForm').reset();

    showAlert('scheduleAlerts', 'Schedule berhasil dibuat!', 'success');
}

function editSchedule(scheduleId) {
    const schedule = schedules.find(s => s.id === scheduleId);
    if (!schedule) return;

    // Populate edit form
    document.getElementById('editScheduleId').value = schedule.id;
    document.getElementById('editScheduleTlId').value = schedule.tl_id;
    document.getElementById('editScheduleTlName').value = schedule.tl_name;
    document.getElementById('editSchedulePerson').value = schedule.person;
    document.getElementById('editScheduleStartDate').value = schedule.start_date;
    document.getElementById('editScheduleEndDate').value = schedule.end_date;
    document.getElementById('editScheduleReason').value = schedule.reason;

    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('editScheduleModal'));
    modal.show();
}

function updateSchedule() {
    const scheduleId = document.getElementById('editScheduleId').value;
    const formData = {
        id: scheduleId,
        tl_id: document.getElementById('editScheduleTlId').value,
        tl_name: document.getElementById('editScheduleTlName').value,
        person: document.getElementById('editSchedulePerson').value,
        start_date: document.getElementById('editScheduleStartDate').value,
        end_date: document.getElementById('editScheduleEndDate').value,
        reason: document.getElementById('editScheduleReason').value
    };

    socket.emit('edit_schedule', formData);

    // Close modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('editScheduleModal'));
    modal.hide();

    showAlert('scheduleAlerts', 'Schedule berhasil diupdate!', 'success');
}

function deleteSchedule(scheduleId) {
    if (!confirm('Yakin ingin menghapus schedule ini?')) return;

    socket.emit('delete_schedule', { id: scheduleId });
    showAlert('scheduleAlerts', 'Schedule berhasil dihapus!', 'info');
}

function renderSchedules() {
    const container = document.getElementById('schedulesList');

    if (schedules.length === 0) {
        container.innerHTML = '<div class="list-group-item text-center text-muted"><em>Tidak ada schedule</em></div>';
        return;
    }

    container.innerHTML = schedules.map(schedule => createScheduleItem(schedule)).join('');
}

function createScheduleItem(schedule) {
    const reasonClass = schedule.reason.toLowerCase().replace(' ', '-');
    const badgeColor = {
        'maintenance': 'warning',
        'refill-fuel': 'info',
        'produksi': 'success'
    }[reasonClass] || 'secondary';

    return `
        <div class="schedule-item reason-${reasonClass}">
            <div class="d-flex justify-content-between align-items-start">
                <div class="flex-grow-1">
                    <div class="schedule-item-title">${schedule.tl_name} (${schedule.tl_id})</div>
                    <div class="schedule-item-info">
                        <i class="bi bi-person"></i> ${schedule.person}<br>
                        <i class="bi bi-calendar-range"></i> ${schedule.start_date} - ${schedule.end_date}
                    </div>
                    <span class="badge bg-${badgeColor} mt-2">${schedule.reason}</span>
                </div>
                <div class="d-flex gap-1">
                    <button class="btn btn-sm btn-outline-primary" onclick="editSchedule('${schedule.id}')">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteSchedule('${schedule.id}')">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
}

// ========================================
// Alert Messages
// ========================================
function showAlert(containerId, message, type) {
    const container = document.getElementById(containerId);
    const alert = document.createElement('div');
    alert.className = `alert alert-${type} alert-dismissible fade show`;
    alert.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    container.innerHTML = '';
    container.appendChild(alert);

    // Auto-dismiss after 5 seconds
    setTimeout(() => {
        alert.classList.remove('show');
        setTimeout(() => alert.remove(), 150);
    }, 5000);
}

// ========================================
// Animations
// ========================================
function animateCardsOnLoad() {
    const cards = document.querySelectorAll('.main-card');
    cards.forEach((card, index) => {
        card.style.animationDelay = `${index * 0.1}s`;
    });
}

// ========================================
// Expose functions to global scope
// ========================================
window.editSchedule = editSchedule;
window.deleteSchedule = deleteSchedule;
