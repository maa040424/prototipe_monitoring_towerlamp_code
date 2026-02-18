// ========================================
// Schedule Page - Schedule Management
// ========================================

// ========================================
// Page-Specific Data Update Handlers
// ========================================
function onTLDataUpdated() {
    // Refresh TL dropdowns
    // Create form is always visible
    populateTLDropdown('scheduleTlId');

    // Edit modal - only if open
    const editModal = document.getElementById('editScheduleModal');
    if (editModal && editModal.classList.contains('show')) {
        populateTLDropdown('editScheduleTlId');
    }
}

function onSchedulesUpdated() {
    renderSchedules();
}

// ========================================
// TL Dropdown Helper
// ========================================
function populateTLDropdown(selectId) {
    const selectEl = document.getElementById(selectId);
    if (!selectEl) return;

    selectEl.innerHTML = '<option value="">Pilih TL...</option>';

    Object.values(tlData).forEach(tl => {
        const option = document.createElement('option');
        option.value = tl.id;
        option.textContent = `${tl.id} - ${tl.name}`;
        option.dataset.name = tl.name;
        selectEl.appendChild(option);
    });
}

// ========================================
// Schedule Management Functions
// ========================================
function createSchedule(e) {
    e.preventDefault();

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

    // Reset form
    document.getElementById('createScheduleForm').reset();

    showAlert('scheduleAlerts', 'Schedule berhasil dibuat!', 'success');
}

function editSchedule(scheduleId) {
    const schedule = schedules.find(s => s.id === scheduleId);
    if (!schedule) return;

    // Populate form
    document.getElementById('editScheduleId').value = schedule.id;
    document.getElementById('editScheduleTlId').value = schedule.tl_id;
    document.getElementById('editScheduleTlName').value = schedule.tl_name;
    document.getElementById('editSchedulePerson').value = schedule.person;
    document.getElementById('editScheduleStartDate').value = schedule.start_date;
    document.getElementById('editScheduleEndDate').value = schedule.end_date;
    document.getElementById('editScheduleReason').value = schedule.reason;

    // Populate dropdown
    populateTLDropdown('editScheduleTlId');

    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('editScheduleModal'));
    modal.show();
}

function updateSchedule() {
    const formData = {
        id: document.getElementById('editScheduleId').value,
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
}

function deleteSchedule(scheduleId) {
    if (!confirm('Hapus schedule ini?')) return;

    socket.emit('delete_schedule', { id: scheduleId });
}

// ========================================
// Render Functions
// ========================================
function renderSchedules() {
    const container = document.getElementById('schedulesList');
    const countEl = document.getElementById('scheduleCount');

    if (!container) return;

    container.innerHTML = '';

    if (countEl) {
        countEl.textContent = schedules.length;
    }

    if (schedules.length === 0) {
        container.innerHTML = '<div class="text-center text-muted"><em>Tidak ada schedule</em></div>';
        return;
    }

    schedules.forEach(schedule => {
        const item = document.createElement('div');
        item.className = `schedule-item reason-${schedule.reason.toLowerCase().replace(' ', '-')}`;

        item.innerHTML = `
            <div class="d-flex justify-content-between align-items-start">
                <div>
                    <div class="schedule-item-title">
                        ${schedule.tl_id} - ${schedule.tl_name}
                    </div>
                    <div class="schedule-item-info">
                        <i class="bi bi-person"></i> ${schedule.person} | 
                        <i class="bi bi-calendar"></i> ${schedule.start_date} - ${schedule.end_date} |
                        <i class="bi bi-tag"></i> ${schedule.reason}
                    </div>
                </div>
                <div class="btn-group btn-group-sm">
                    <button class="btn btn-outline-primary" onclick="editSchedule('${schedule.id}')">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-outline-danger" onclick="deleteSchedule('${schedule.id}')">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </div>
        `;

        container.appendChild(item);
    });
}

// ========================================
// Event Listeners
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    console.log('[Schedule] Page loaded');

    // Create schedule form
    const createForm = document.getElementById('createScheduleForm');
    if (createForm) {
        createForm.addEventListener('submit', createSchedule);

        // Populate TL dropdown when page loads
        populateTLDropdown('scheduleTlId');

        // TL ID change handler for auto-fill
        document.getElementById('scheduleTlId').addEventListener('change', (e) => {
            const selectedOption = e.target.selectedOptions[0];
            const tlName = selectedOption?.dataset.name || '';
            document.getElementById('scheduleTlName').value = tlName;
        });
    }

    // Edit TL ID change handler
    const editTlId = document.getElementById('editScheduleTlId');
    if (editTlId) {
        editTlId.addEventListener('change', (e) => {
            const selectedOption = e.target.selectedOptions[0];
            const tlName = selectedOption?.dataset.name || '';
            document.getElementById('editScheduleTlName').value = tlName;
        });
    }

    // Update schedule button
    const updateBtn = document.getElementById('updateScheduleBtn');
    if (updateBtn) {
        updateBtn.addEventListener('click', updateSchedule);
    }

    // Request schedules from server
    socket.emit('get_schedules');

    // Initial render
    renderSchedules();
});

console.log('[Schedule] Script loaded');
