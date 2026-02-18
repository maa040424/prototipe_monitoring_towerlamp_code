// ========================================
// Dashboard Page - Monitoring View
// Shows only ONLINE/ACTIVE Tower Lamps
// ========================================

// ========================================
// Page-Specific Data Update Handlers
// ========================================
function onTLDataUpdated() {
    renderHMCards();
    renderOnlineTLCards();
    updateStats();
}

function onHMDataUpdated() {
    renderHMCards();
    updateStats();
}

// ========================================
// Render Functions
// ========================================
function renderHMCards() {
    const container = document.getElementById('hmCards');
    if (!container) return;

    const hmItems = Object.values(hmData);

    if (hmItems.length === 0) {
        container.innerHTML = `
            <div class="col-12 text-center text-muted">
                <em>Tidak ada TL dengan HM tinggi</em>
            </div>
        `;
        return;
    }

    container.innerHTML = '';
    hmItems.forEach(tl => {
        const card = createCard(tl);
        container.appendChild(card);
    });
}

function renderOnlineTLCards() {
    const container = document.getElementById('onlineTLCards');
    if (!container) return;

    // Filter only ONLINE/ON TLs
    const onlineTLs = Object.values(tlData).filter(tl => tl.status === 'ON');

    if (onlineTLs.length === 0) {
        container.innerHTML = `
            <div class="col-12 text-center text-muted">
                <em>Tidak ada Tower Lamp yang online</em>
            </div>
        `;
        return;
    }

    container.innerHTML = '';
    onlineTLs.forEach(tl => {
        const card = createCard(tl);
        container.appendChild(card);
    });
}

function updateStats() {
    const totalTLs = Object.keys(tlData).length;
    const onlineTLs = Object.values(tlData).filter(tl => tl.status === 'ON').length;
    const hmPriority = Object.keys(hmData).length;
    const lowFuel = Object.values(tlData).filter(tl => {
        const fuelValue = parseInt(tl.fuel);
        return !isNaN(fuelValue) && fuelValue < 30;
    }).length;

    const totalEl = document.getElementById('totalTL');
    const onlineEl = document.getElementById('onlineTL');
    const hmEl = document.getElementById('hmPriorityCount');
    const fuelEl = document.getElementById('lowFuelCount');

    if (totalEl) totalEl.textContent = totalTLs;
    if (onlineEl) onlineEl.textContent = onlineTLs;
    if (hmEl) hmEl.textContent = hmPriority;
    if (fuelEl) fuelEl.textContent = lowFuel;
}

// ========================================
// Initialization
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    console.log('[Dashboard] Page loaded');

    // Initial render
    renderHMCards();
    renderOnlineTLCards();
    updateStats();

    // Request initial data
    socket.emit('get_schedules');
});

console.log('[Dashboard] Script loaded');
