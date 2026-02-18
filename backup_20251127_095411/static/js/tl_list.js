// ========================================
// TL List Page - Full Tower Lamp Listing
// ========================================

let filteredData = {};
let currentFilters = {
    search: '',
    status: '',
    hm: '',
    sort: 'id'
};

// ========================================
// Page-Specific Data Update Handlers
// ========================================
function onTLDataUpdated() {
    applyFilters();
}

// ========================================
// Filter & Search Functions
// ========================================
function applyFilters() {
    filteredData = {};

    Object.values(tlData).forEach(tl => {
        // Search filter
        if (currentFilters.search) {
            const searchTerm = currentFilters.search.toLowerCase();
            const matchId = tl.id.toLowerCase().includes(searchTerm);
            const matchName = tl.name.toLowerCase().includes(searchTerm);
            if (!matchId && !matchName) return;
        }

        // Status filter
        if (currentFilters.status && tl.status !== currentFilters.status) {
            return;
        }

        // HM filter
        if (currentFilters.hm === 'low' && tl.hm >= 4000) {
            return;
        }
        if (currentFilters.hm === 'high' && tl.hm < 4000) {
            return;
        }

        filteredData[tl.id] = tl;
    });

    renderTLCards();
}

function sortData() {
    const tlList = Object.values(filteredData);

    switch (currentFilters.sort) {
        case 'id':
            tlList.sort((a, b) => a.id.localeCompare(b.id));
            break;
        case 'hm':
            tlList.sort((a, b) => b.hm - a.hm);
            break;
        case 'fuel':
            tlList.sort((a, b) => {
                const fuelA = parseInt(a.fuel) || 0;
                const fuelB = parseInt(b.fuel) || 0;
                return fuelA - fuelB;
            });
            break;
    }

    return tlList;
}

// ========================================
// Render Functions
// ========================================
function renderTLCards() {
    const container = document.getElementById('tlCards');
    const countEl = document.getElementById('tlCount');

    if (!container) return;

    container.innerHTML = '';

    const tlList = sortData();

    if (countEl) {
        countEl.textContent = tlList.length;
    }

    if (tlList.length === 0) {
        container.innerHTML = '<div class="col-12 text-center text-muted"><em>Tidak ada TL yang sesuai filter</em></div>';
        return;
    }

    tlList.forEach(tl => {
        const card = createCard(tl);
        container.appendChild(card);
    });
}

// ========================================
// Event Listeners
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    console.log('[TL List] Page loaded');

    // Search input
    const searchInput = document.getElementById('searchTL');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            currentFilters.search = e.target.value;
            applyFilters();
        });
    }

    // Status filter
    const statusFilter = document.getElementById('statusFilter');
    if (statusFilter) {
        statusFilter.addEventListener('change', (e) => {
            currentFilters.status = e.target.value;
            applyFilters();
        });
    }

    // HM filter
    const hmFilter = document.getElementById('hmFilter');
    if (hmFilter) {
        hmFilter.addEventListener('change', (e) => {
            currentFilters.hm = e.target.value;
            applyFilters();
        });
    }

    // Sort selector
    const sortBy = document.getElementById('sortBy');
    if (sortBy) {
        sortBy.addEventListener('change', (e) => {
            currentFilters.sort = e.target.value;
            renderTLCards();
        });
    }

    // Clear filters button
    const clearBtn = document.getElementById('clearFilters');
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            currentFilters = { search: '', status: '', hm: '', sort: 'id' };
            searchInput.value = '';
            statusFilter.value = '';
            hmFilter.value = '';
            sortBy.value = 'id';
            applyFilters();
        });
    }

    // Initial render
    applyFilters();
});

console.log('[TL List] Script loaded');
