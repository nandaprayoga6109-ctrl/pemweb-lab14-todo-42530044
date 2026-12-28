
/*
 * TaskFlow Frontend — ES6, Fetch API CRUD, 5 UI States
 */

const API_BASE = '/api/tasks';

// Seleksi elemen DOM
const connBadge = document.querySelector('#conn-badge');
const statTotal = document.querySelector('#stat-total');
const statActive = document.querySelector('#stat-active');
const statDone = document.querySelector('#stat-done');
const statProgress = document.querySelector('#stat-progress');

const taskForm = document.querySelector('#task-form');
const taskIdInput = document.querySelector('#task-id');
const titleInput = document.querySelector('#task-title');
const categoryInput = document.querySelector('#task-category');
const priorityInput = document.querySelector('#task-priority');
const dueInput = document.querySelector('#task-due');
const titleError = document.querySelector('#title-error');
const btnSubmit = document.querySelector('#btn-submit');
const btnCancelEdit = document.querySelector('#btn-cancel-edit');
const formHeading = document.querySelector('#form-heading');

const searchInput = document.querySelector('#search-input');
const filterGroup = document.querySelector('#filter-group');
const statePanel = document.querySelector('#state-panel');
const taskListEl = document.querySelector('#task-list');

const deleteModal = document.querySelector('#delete-modal');
const deleteModalText = document.querySelector('#delete-modal-text');
const btnCancelDelete = document.querySelector('#btn-cancel-delete');
const btnConfirmDelete = document.querySelector('#btn-confirm-delete');
const toast = document.querySelector('#toast');

// State aplikasi
let currentFilter = 'all';
let currentTasks = [];
let pendingDeleteId = null;
let latestRequestId = 0;
let toastTimer = null;
let searchTimer = null;

// Notifikasi Toast
const showToast = (message, isError = false) => {
    toast.textContent = message;
    toast.classList.remove('hidden', 'error');
    if (isError) toast.classList.add('error');

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add('hidden'), 2800);
};

// Helper Fetch API
const apiRequest = async (url, options = {}) => {
    const response = await fetch(url, {
        headers: { 'Content-Type': 'application/json' },
        ...options
    });

    if (!response.ok) {
        throw new Error(`Permintaan gagal (${response.status})`);
    }

    return response.json().catch(() => ({}));
};

// Pengatur status UI
const setViewState = (mode, message = '') => {
    statePanel.classList.remove('hidden', 'error');
    taskListEl.replaceChildren();

    if (mode === 'loading') {
        statePanel.classList.add('hidden');
        const fragment = document.createDocumentFragment();

        for (let i = 0; i < 3; i++) {
            const bar = document.createElement('div');
            bar.className = 'skeleton-bar';
            fragment.appendChild(bar);
        }

        taskListEl.appendChild(fragment);
        return;
    }

    if (mode === 'empty') {
        statePanel.textContent = message || 'Belum ada tugas yang cocok. Tambahkan tugas baru di atas!';
        return;
    }

    if (mode === 'error') {
        statePanel.classList.add('error');

        const p = document.createElement('p');
        p.textContent = message || 'Gagal terhubung ke server API.';

        const retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'btn btn-danger btn-sm';
        retryBtn.textContent = 'Coba Lagi (Retry)';
        retryBtn.addEventListener('click', loadTasks);

        statePanel.append(p, retryBtn);
        return;
    }

    statePanel.classList.add('hidden');
};

// Update statistik
const updateSummaryCards = (tasks) => {
    const total = tasks.length;
    const done = tasks.filter(t => Boolean(Number(t.is_done))).length;
    const active = total - done;

    statTotal.textContent = total;
    statActive.textContent = active;
    statDone.textContent = done;
    statProgress.textContent = total
        ? `${Math.round(done / total * 100)}%`
        : '0%';
};

// Badge prioritas
const getPriorityClass = (priority) => {
    if (priority === 'Tinggi') return 'pill-high';
    if (priority === 'Sedang') return 'pill-medium';
    return 'pill-low';
};

// Render daftar tugas
const renderTasks = (tasks) => {
    const keyword = searchInput.value.trim().toLowerCase();

    const filtered = tasks.filter(task => {
        const matchKeyword =
            task.title.toLowerCase().includes(keyword) ||
            task.category.toLowerCase().includes(keyword);

        const matchStatus =
            currentFilter === 'all' ||
            (currentFilter === 'active' && !Number(task.is_done)) ||
            (currentFilter === 'done' && Number(task.is_done));

        return matchKeyword && matchStatus;
    });

    if (filtered.length === 0) {
        setViewState('empty', 'Tidak ada tugas pada filter atau kata kunci ini.');
        return;
    }

    setViewState('success');

    const fragment = document.createDocumentFragment();

    filtered.forEach(task => {
        const isDone = Boolean(Number(task.is_done));

        const li = document.createElement('li');
        li.className = 'task-item';
        if (isDone) li.classList.add('is-done');
        li.dataset.id = task.id;

        // Kolom kiri: Checkbox + Judul + Metadata
        const left = document.createElement('div');
        left.className = 'task-left';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'task-check';
        checkbox.checked = isDone;
        checkbox.setAttribute('aria-label', `Tandai selesai: ${task.title}`);

        const info = document.createElement('div');

        const title = document.createElement('div');
        title.className = 'task-title';
        title.textContent = task.title;

        const meta = document.createElement('div');
        meta.className = 'task-meta';

        const category = document.createElement('span');
        category.className = 'pill';
        category.textContent = task.category;

        const priority = document.createElement('span');
        priority.className = `pill ${getPriorityClass(task.priority)}`;
        priority.textContent = task.priority;

        meta.append(category, priority);

        if (task.due_date) {
            const due = document.createElement('span');
            due.className = 'pill';
            due.textContent = `Tenggat: ${task.due_date}`;

            const dueDate = new Date(`${String(task.due_date).slice(0, 10)}T00:00:00`);
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            if (!isDone && dueDate < today) {
                due.classList.add('pill-high');
                due.textContent += ' • Terlambat';
            }

            meta.appendChild(due);
        }

        info.append(title, meta);
        left.append(checkbox, info);

        // Kolom kanan: Edit & Hapus
        const actions = document.createElement('div');
        actions.className = 'task-actions';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'btn btn-secondary btn-sm';
        editBtn.dataset.action = 'edit';
        editBtn.textContent = 'Edit';

        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'btn btn-danger btn-sm';
        deleteBtn.dataset.action = 'delete';
        deleteBtn.textContent = 'Hapus';

        actions.append(editBtn, deleteBtn);
        li.append(left, actions);
        fragment.appendChild(li);
    });

    taskListEl.replaceChildren(fragment);
};

// READ: Mengambil daftar tugas
const loadTasks = async () => {
    const requestId = ++latestRequestId;
    setViewState('loading');

    try {
        const params = new URLSearchParams({
            search: searchInput.value.trim(),
            status: currentFilter
        });

        const result = await apiRequest(`${API_BASE}?${params.toString()}`);

        if (requestId !== latestRequestId) return;

        currentTasks = result.data || [];
        connBadge.textContent = 'API: Ready';
        connBadge.classList.remove('offline');

        updateSummaryCards(currentTasks);
        renderTasks(currentTasks);
    } catch (error) {
        if (requestId !== latestRequestId) return;

        connBadge.textContent = 'API: Offline';
        connBadge.classList.add('offline');
        setViewState('error', `Gagal memuat tugas: ${error.message}`);
    }
};

// Reset form
const resetFormMode = () => {
    taskForm.reset();
    taskIdInput.value = '';
    priorityInput.value = 'Sedang';

    titleInput.classList.remove('is-invalid');
    titleError.textContent = '';

    formHeading.textContent = 'Tambah Tugas Baru';
    btnSubmit.textContent = 'Simpan Tugas';
    btnCancelEdit.classList.add('hidden');
};

// Validasi judul tugas
titleInput.addEventListener('input', () => {
    const length = titleInput.value.trim().length;
    const invalid = length > 0 && (length < 3 || length > 150);

    titleInput.classList.toggle('is-invalid', invalid);
    titleError.textContent = invalid
        ? 'Judul tugas minimal 3 karakter dan maksimal 150 karakter.'
        : '';
});

// CREATE / UPDATE
taskForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const title = titleInput.value.trim();

    if (title.length < 3 || title.length > 150) {
        titleInput.classList.add('is-invalid');
        titleError.textContent = 'Judul tugas minimal 3 karakter.';
        titleInput.focus();
        return;
    }

    const editedId = taskIdInput.value;
    const isEditMode = Boolean(editedId);

    const existingTask = isEditMode
        ? currentTasks.find(task => Number(task.id) === Number(editedId))
        : null;

    const payload = {
        title: title,
        category: categoryInput.value,
        priority: priorityInput.value,
        due_date: dueInput.value || null,
        is_done: existingTask ? Number(existingTask.is_done) : 0
    };

    btnSubmit.disabled = true;
    btnSubmit.textContent = isEditMode ? 'Memperbarui...' : 'Menyimpan...';

    try {
        const result = await apiRequest(
            isEditMode ? `${API_BASE}/${editedId}` : API_BASE,
            {
                method: isEditMode ? 'PUT' : 'POST',
                body: JSON.stringify(payload)
            }
        );

        showToast(result.message ||
            (isEditMode ? 'Tugas berhasil diperbarui.' : 'Tugas berhasil disimpan.'));

        resetFormMode();
        await loadTasks();
    } catch (error) {
        showToast(error.message, true);
    } finally {
        btnSubmit.disabled = false;
        btnSubmit.textContent = 'Simpan Tugas';
    }
});

btnCancelEdit.addEventListener('click', resetFormMode);

// EVENT DELEGATION: Satu listener untuk Toggle, Edit, Hapus
taskListEl.addEventListener('click', async (event) => {
    const actionEl = event.target.closest('[data-action]');
    if (!actionEl) return;

    const li = actionEl.closest('.task-item');
    if (!li) return;

    const id = Number(li.dataset.id);
    const task = currentTasks.find(item => Number(item.id) === id);
    if (!task) return;

    const action = actionEl.dataset.action;

    if (action === 'edit') {
        taskIdInput.value = task.id;
        titleInput.value = task.title;
        categoryInput.value = task.category;
        priorityInput.value = task.priority;
        dueInput.value = task.due_date
            ? String(task.due_date).slice(0, 10)
            : '';

        formHeading.textContent = `Edit Tugas #${task.id}`;
        btnSubmit.textContent = 'Simpan Perubahan';
        btnCancelEdit.classList.remove('hidden');

        titleInput.focus();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    if (action === 'delete') {
        pendingDeleteId = id;
        deleteModalText.textContent =
            `Yakin ingin menghapus tugas "${task.title}"?`;
        deleteModal.classList.remove('hidden');
    }
});

// Toggle status checkbox
taskListEl.addEventListener('change', async (event) => {
    if (!event.target.classList.contains('task-check')) return;

    const li = event.target.closest('.task-item');
    const id = Number(li.dataset.id);
    const task = currentTasks.find(item => Number(item.id) === id);

    if (!task) return;

    event.target.disabled = true;

    try {
        await apiRequest(`${API_BASE}/${id}`, {
            method: 'PUT',
            body: JSON.stringify({
                title: task.title,
                category: task.category,
                priority: task.priority,
                due_date: task.due_date
                    ? String(task.due_date).slice(0, 10)
                    : null,
                is_done: event.target.checked ? 1 : 0
            })
        });

        showToast(event.target.checked
            ? 'Tugas ditandai selesai!'
            : 'Tugas diaktifkan kembali.');

        await loadTasks();
    } catch (error) {
        event.target.checked = !event.target.checked;
        showToast(error.message, true);
        event.target.disabled = false;
    }
});

// Modal hapus
const closeDeleteModal = () => {
    pendingDeleteId = null;
    deleteModal.classList.add('hidden');
};

btnCancelDelete.addEventListener('click', closeDeleteModal);

deleteModal.addEventListener('click', (event) => {
    if (event.target === deleteModal) closeDeleteModal();
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeDeleteModal();
});

btnConfirmDelete.addEventListener('click', async () => {
    if (!pendingDeleteId) return;

    btnConfirmDelete.disabled = true;

    try {
        const result = await apiRequest(`${API_BASE}/${pendingDeleteId}`, {
            method: 'DELETE'
        });

        closeDeleteModal();
        showToast(result.pesan || result.message || 'Tugas berhasil dihapus.');
        resetFormMode();
        await loadTasks();
    } catch (error) {
        showToast(error.message, true);
    } finally {
        btnConfirmDelete.disabled = false;
    }
});

// Pencarian live dengan debounce 300ms
searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => renderTasks(currentTasks), 300);
});

// Filter status
filterGroup.addEventListener('click', (event) => {
    const button = event.target.closest('.filter-btn');
    if (!button) return;

    currentFilter = button.dataset.status;

    filterGroup.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.toggle('active', btn === button);
    });

    renderTasks(currentTasks);
});

// Muat data awal
loadTasks();
