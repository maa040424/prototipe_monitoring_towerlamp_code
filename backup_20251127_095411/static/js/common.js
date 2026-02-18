// ========================================
// TLTS Dashboard - Common Shared Logic
// Socket.IO connection and shared data
// ========================================

// Socket.IO connection
const socket = io({
    transports: ['polling']
});

// Shared data stores
let tlData = {};
let hmData = {};
let schedules = [];

// ========================================
// Socket.IO Event Listeners
// ========================================
socket.on('connect', () => {
    console.log('[Socket.IO] Connected to server');
});

socket.on('disconnect', () => {
    console.log('[Socket.IO] Disconnected from server');
});

socket.on('tl_update', (data) => {
    updateTLData(data);
});

socket.on('hm_update', (data) => {
    updateHMData(data);
});

socket.on('schedule_update', (data) => {
    schedules = data;
    if (typeof onSchedulesUpdated === 'function') {
        onSchedulesUpdated();
    }
});

socket.on('serial_status', (data) => {
    const statusEl = document.getElementById('serialStatus');
    if (statusEl) {
        statusEl.textContent = data.message;
    }
});

socket.on('rx_status', (data) => {
    const statusEl = document.getElementById('refreshStatus');
    if (statusEl) {
        statusEl.textContent = data.message;
        setTimeout(() => {
            statusEl.textContent = '';
        }, 3000);
    }
});

// ========================================
// Data Update Functions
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

    // Trigger page-specific update
    if (typeof onTLDataUpdated === 'function') {
        onTLDataUpdated();
    }
}

function updateHMData(data) {
    if (Array.isArray(data)) {
        // Clear and rebuild
        hmData = {};
        data.forEach(hm => {
            hmData[hm.id] = hm;
        });
    } else {
        // Single update
        hmData[data.id] = data;
    }

    // Trigger page-specific update
    if (typeof onHMDataUpdated === 'function') {
        onHMDataUpdated();
    }
}

// ========================================
// Shared Utility Functions
// ========================================
function createCard(tl) {
    const card = document.createElement('div');
    card.className = 'col';

    const statusBadge = tl.status === 'ON'
        ? '<span class="badge bg-success">ON</span>'
        : '<span class="badge bg-secondary">OFF</span>';

    const dummyBadge = tl.isDummy
        ? '<span class="badge bg-info ms-1">Dummy</span>'
        : '';

    const hmClass = tl.hm >= 5000 ? 'hm-danger' : (tl.hm >= 4000 ? 'hm-warning' : '');

    const maintenanceAlert = tl.hm >= 4000
        ? '<div class="alert alert-danger p-2 mt-2 mb-0"><i class="bi bi-exclamation-triangle-fill"></i> Perlu Maintenance!</div>'
        : '';

    // Create GPS clickable link
    let gpsDisplay = 'N/A';
    if (tl.gps && tl.gps !== 'N/A') {
        const mapsUrl = `https://www.google.com/maps?q=${tl.gps}`;
        gpsDisplay = `<a href="${mapsUrl}" target="_blank" class="gps-link" title="Buka di Google Maps">${tl.gps} <i class="bi bi-box-arrow-up-right"></i></a>`;
    }

    card.innerHTML = `
        <div class="item-card level-${tl.level || 0}">
            <h6 class="card-title">${tl.name || tl.id}</h6>
            <p class="card-text"><strong>ID:</strong> ${tl.id}</p>
            <p class="card-text"><strong>Status:</strong> ${statusBadge}${dummyBadge}</p>
            <p class="card-text ${hmClass}"><strong>HM:</strong> ${tl.hm} sec</p>
            <p class="card-text"><strong>Fuel:</strong> ${tl.fuel}</p>
            <p class="card-text"><strong>GPS:</strong> ${gpsDisplay}</p>
            ${maintenanceAlert}
        </div>
    `;

    return card;
}

// ========================================
// API Functions
// ========================================
function toggleDummyData(enabled) {
    fetch('/api/dummy/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: enabled })
    })
        .then(res => res.json())
        .then(data => {
            console.log('[API] Dummy mode:', data.message);
        })
        .catch(err => {
            console.error('[API] Error toggling dummy:', err);
        });
}

function refreshRX() {
    socket.emit('refresh_rx');
    const statusEl = document.getElementById('refreshStatus');
    if (statusEl) {
        statusEl.textContent = 'Refreshing...';
    }
}

function scanSerialPorts() {
    const statusEl = document.getElementById('serialStatus');
    const selectEl = document.getElementById('serialPortSelect');

    if (statusEl) {
        statusEl.textContent = 'Scanning ports...';
    }

    fetch('/api/serial/scan')
        .then(res => res.json())
        .then(data => {
            if (selectEl) {
                selectEl.innerHTML = '<option value="">Pilih Port...</option>';

                if (data.success && data.ports.length > 0) {
                    data.ports.forEach(port => {
                        const option = document.createElement('option');
                        option.value = port.port;
                        option.textContent = `${port.port} - ${port.description}`;
                        selectEl.appendChild(option);
                    });

                    if (statusEl) {
                        statusEl.textContent = `${data.ports.length} port(s) ditemukan`;
                    }
                } else {
                    if (statusEl) {
                        statusEl.textContent = 'Tidak ada port yang terdeteksi';
                    }
                }
            }
        })
        .catch(err => {
            console.error('[API] Error scanning ports:', err);
            if (statusEl) {
                statusEl.textContent = 'Error scanning ports';
            }
        });
}

function openSerialPort() {
    const selectEl = document.getElementById('serialPortSelect');
    const portName = selectEl ? selectEl.value : '';

    if (!portName) {
        alert('Pilih port terlebih dahulu!');
        return;
    }

    fetch('/api/serial/open', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ port: portName })
    })
        .then(res => res.json())
        .then(data => {
            const statusEl = document.getElementById('serialStatus');
            if (statusEl) {
                statusEl.textContent = data.message;
            }
        })
        .catch(err => {
            console.error('[API] Error opening port:', err);
        });
}

function closeSerialPort() {
    fetch('/api/serial/close', {
        method: 'POST'
    })
        .then(res => res.json())
        .then(data => {
            const statusEl = document.getElementById('serialStatus');
            if (statusEl) {
                statusEl.textContent = data.message;
            }
        })
        .catch(err => {
            console.error('[API] Error closing port:', err);
        });
}

// ========================================
// Helper Functions
// ========================================
function showAlert(containerId, message, type = 'info') {
    const container = document.getElementById(containerId);
    if (!container) return;

    const alert = document.createElement('div');
    alert.className = `alert alert-${type} alert-dismissible fade show`;
    alert.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    container.appendChild(alert);

    setTimeout(() => {
        alert.remove();
    }, 5000);
}

// ========================================
// Event Listeners
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    console.log('[Common] Script loaded');

    // Dummy data toggle
    const toggleDummy = document.getElementById('toggleDummy');
    if (toggleDummy) {
        toggleDummy.addEventListener('change', (e) => {
            toggleDummyData(e.target.checked);
        });
    }

    // Refresh RX button
    const refreshBtn = document.getElementById('refreshRxBtn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', refreshRX);
    }

    // Serial port controls
    const scanPortBtn = document.getElementById('scanPortBtn');
    const openPortBtn = document.getElementById('openPortBtn');
    const closePortBtn = document.getElementById('closePortBtn');

    if (scanPortBtn) {
        scanPortBtn.addEventListener('click', scanSerialPorts);
        // Auto-scan on page load if on dashboard
        if (window.location.pathname === '/' || window.location.pathname === '/dashboard') {
            scanSerialPorts();
        }
    }

    if (openPortBtn) {
        openPortBtn.addEventListener('click', openSerialPort);
    }

    if (closePortBtn) {
        closePortBtn.addEventListener('click', closeSerialPort);
    }
});

console.log('[TLTS] Common script initialized');
