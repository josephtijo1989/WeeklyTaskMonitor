document.addEventListener('DOMContentLoaded', () => {
    const taskForm = document.getElementById('taskForm');
    const tasksList = document.getElementById('tasksList');
    const completionInput = document.getElementById('completionInput');
    const completionValue = document.getElementById('completionValue');

    // Filter elements
    const projectFilter = document.getElementById('projectFilter');
    const employeeFilter = document.getElementById('employeeFilter');

    // Form elements
    const projectInput = document.getElementById('projectInput');
    const employeeInput = document.getElementById('employeeInput');

    // Modal elements
    const manageModal = document.getElementById('manageModal');
    const manageDataBtn = document.getElementById('manageDataBtn');
    const closeModal = document.querySelector('.close-modal');
    const projectsTableBody = document.querySelector('#projectsTable tbody');
    const employeesTableBody = document.querySelector('#employeesTable tbody');

    let allTasks = [];
    let allProjects = [];
    let allEmployees = [];

    // Initial Load
    fetchTasks();
    fetchProjects();
    fetchEmployees();

    // Update slider value display
    completionInput.addEventListener('input', (e) => {
        completionValue.textContent = e.target.value;
    });

    // Filter event listeners
    projectFilter.addEventListener('change', filterTasks);
    employeeFilter.addEventListener('change', filterTasks);

    // Modal Event Listeners
    manageDataBtn.onclick = () => {
        manageModal.style.display = "block";
        renderManagementTables();
    }

    closeModal.onclick = () => {
        manageModal.style.display = "none";
    }

    window.onclick = (event) => {
        if (event.target == manageModal) {
            manageModal.style.display = "none";
        }
    }

    // --- Data Fetching & Rendering ---

    async function fetchProjects() {
        try {
            const response = await fetch('/api/projects');
            allProjects = await response.json();
            populateDropdowns();
        } catch (error) {
            console.error('Error fetching projects:', error);
        }
    }

    async function fetchEmployees() {
        try {
            const response = await fetch('/api/employees');
            allEmployees = await response.json();
            populateDropdowns();
        } catch (error) {
            console.error('Error fetching employees:', error);
        }
    }

    function populateDropdowns() {
        // Populate Project Filter
        const currentProjectFilter = projectFilter.value;
        projectFilter.innerHTML = '<option value="all">All Projects</option>';
        allProjects.forEach(p => {
            if (p.is_active) {
                const option = document.createElement('option');
                option.value = p.name;
                option.textContent = p.name;
                projectFilter.appendChild(option);
            }
        });
        projectFilter.value = currentProjectFilter;

        // Populate Employee Filter
        const currentEmployeeFilter = employeeFilter.value;
        employeeFilter.innerHTML = '<option value="all">All Employees</option>';
        allEmployees.forEach(e => {
            if (e.is_active) {
                const option = document.createElement('option');
                option.value = e.name;
                option.textContent = e.name;
                employeeFilter.appendChild(option);
            }
        });
        employeeFilter.value = currentEmployeeFilter;

        // Populate Form Project Input
        projectInput.innerHTML = '<option value="" disabled selected>Select Project</option>';
        allProjects.forEach(p => {
            if (p.is_active) {
                const option = document.createElement('option');
                option.value = p.name;
                option.textContent = p.name;
                projectInput.appendChild(option);
            }
        });

        // Populate Form Employee Input
        employeeInput.innerHTML = '<option value="" disabled selected>Select Employee</option>';
        allEmployees.forEach(e => {
            if (e.is_active) {
                const option = document.createElement('option');
                option.value = e.name;
                option.textContent = e.name;
                employeeInput.appendChild(option);
            }
        });
    }

    function renderManagementTables() {
        // Render Projects Table
        projectsTableBody.innerHTML = '';
        allProjects.forEach(p => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${p.name}</td>
                <td>
                    <label class="switch">
                        <input type="checkbox" ${p.is_active ? 'checked' : ''} onchange="toggleProject(${p.id}, this.checked)">
                        <span class="slider round"></span>
                    </label>
                </td>
            `;
            projectsTableBody.appendChild(row);
        });

        // Render Employees Table
        employeesTableBody.innerHTML = '';
        allEmployees.forEach(e => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${e.name}</td>
                <td>
                    <label class="switch">
                        <input type="checkbox" ${e.is_active ? 'checked' : ''} onchange="toggleEmployee(${e.id}, this.checked)">
                        <span class="slider round"></span>
                    </label>
                </td>
            `;
            employeesTableBody.appendChild(row);
        });
    }

    // --- Management Actions ---

    window.addProject = async () => {
        const input = document.getElementById('newProjectInput');
        const name = input.value.trim();
        if (!name) return;

        try {
            const response = await fetch('/api/projects', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name })
            });
            if (response.ok) {
                input.value = '';
                await fetchProjects();
                renderManagementTables();
            } else {
                alert('Error adding project');
            }
        } catch (error) {
            console.error('Error:', error);
        }
    };

    window.addEmployee = async () => {
        const input = document.getElementById('newEmployeeInput');
        const name = input.value.trim();
        if (!name) return;

        try {
            const response = await fetch('/api/employees', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name })
            });
            if (response.ok) {
                input.value = '';
                await fetchEmployees();
                renderManagementTables();
            } else {
                alert('Error adding employee');
            }
        } catch (error) {
            console.error('Error:', error);
        }
    };

    window.toggleProject = async (id, isActive) => {
        try {
            await fetch(`/api/projects/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ is_active: isActive ? 1 : 0 })
            });
            await fetchProjects();
        } catch (error) {
            console.error('Error toggling project:', error);
        }
    };

    window.toggleEmployee = async (id, isActive) => {
        try {
            await fetch(`/api/employees/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ is_active: isActive ? 1 : 0 })
            });
            await fetchEmployees();
        } catch (error) {
            console.error('Error toggling employee:', error);
        }
    };

    // --- Task Logic ---

    function filterTasks() {
        const projectValue = projectFilter.value;
        const employeeValue = employeeFilter.value;

        const filteredTasks = allTasks.filter(task => {
            const matchProject = projectValue === 'all' || task.project === projectValue;
            const matchEmployee = employeeValue === 'all' || task.employee === employeeValue;
            return matchProject && matchEmployee;
        });

        renderTasks(filteredTasks);
    }

    // Handle form submission
    taskForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const title = document.getElementById('titleInput').value;
        const employee = document.getElementById('employeeInput').value;
        const project = document.getElementById('projectInput').value;
        const startDate = document.getElementById('startDateInput').value;
        const endDate = document.getElementById('endDateInput').value;
        const completion = completionInput.value;

        try {
            const response = await fetch('/api/tasks', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ title, employee, project, start_date: startDate, end_date: endDate, completion })
            });

            if (response.ok) {
                taskForm.reset();
                completionValue.textContent = '0';
                fetchTasks();
            }
        } catch (error) {
            console.error('Error adding task:', error);
        }
    });

    async function fetchTasks() {
        try {
            const response = await fetch('/api/tasks');
            allTasks = await response.json();
            filterTasks();
        } catch (error) {
            console.error('Error fetching tasks:', error);
        }
    }

    function renderTasks(tasks) {
        tasksList.innerHTML = '';

        if (tasks.length === 0) {
            tasksList.innerHTML = '<div class="no-tasks">No tasks found matching your criteria.</div>';
            return;
        }

        tasks.forEach(task => {
            const card = document.createElement('div');
            card.className = 'task-card';
            card.innerHTML = `
                <div class="task-header">
                    <span class="task-week">${formatWeek(task.week)}</span>
                    <div class="task-actions">
                        <button class="action-btn inactivate-btn" onclick="inactivateTask(${task.id})" title="Inactivate Task">
                            <i class="fa-solid fa-eye-slash"></i>
                        </button>
                        <button class="action-btn delete-btn" onclick="deleteTask(${task.id})" title="Delete Task Permanently">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </div>
                <h3 class="task-title">${task.title}</h3>
                <div class="task-meta">
                    <p><i class="fa-solid fa-briefcase"></i> ${task.project || 'No Project'}</p>
                    <p><i class="fa-solid fa-user"></i> ${task.employee || 'Unassigned'}</p>
                    <p><i class="fa-solid fa-calendar"></i> ${task.start_date || 'N/A'} - ${task.end_date || 'N/A'}</p>
                </div>
                <div class="progress-container">
                    <div class="progress-label">
                        <span>Progress</span>
                        <span id="progress-text-${task.id}">${task.completion}%</span>
                    </div>
                    <div class="progress-bar-bg">
                        <div class="progress-bar-fill" id="progress-fill-${task.id}" style="width: ${task.completion}%"></div>
                    </div>
                </div>
                
                <div class="slider-container">
                    <input type="range" min="0" max="100" value="${task.completion}" 
                           oninput="updateTaskProgress(${task.id}, this.value)">
                </div>
                
                <div class="timeline">
                    ${(task.history || []).map(item => `
                        <div class="timeline-item">
                            <div class="timeline-content">
                                <span class="timeline-date">${formatDate(item.timestamp)}</span>
                                <span class="timeline-value">${item.completion}%</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
            tasksList.appendChild(card);
        });
    }

    function formatDate(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    function formatWeek(weekStr) {
        if (!weekStr) return 'Unknown Week';
        const parts = weekStr.split('-W');
        if (parts.length === 2) {
            const [year, week] = parts;
            return `Week ${week}, ${year}`;
        }
        return weekStr;
    }

    window.inactivateTask = async (id) => {
        if (!confirm('Are you sure you want to inactivate this task? It will be hidden from the main view.')) return;

        try {
            const response = await fetch(`/api/tasks/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ is_active: 0 })
            });

            if (response.ok) {
                fetchTasks();
            }
        } catch (error) {
            console.error('Error inactivating task:', error);
        }
    };

    window.deleteTask = async (id) => {
        if (!confirm('Are you sure you want to PERMANENTLY delete this task? This action cannot be undone.')) return;

        try {
            const response = await fetch(`/api/tasks/${id}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                fetchTasks();
            }
        } catch (error) {
            console.error('Error deleting task:', error);
        }
    };

    let debounceTimer;
    window.updateTaskProgress = (id, value) => {
        document.getElementById(`progress-text-${id}`).textContent = `${value}%`;
        document.getElementById(`progress-fill-${id}`).style.width = `${value}%`;

        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(async () => {
            try {
                await fetch(`/api/tasks/${id}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ completion: value })
                });
                fetchTasks();
            } catch (error) {
                console.error('Error updating task:', error);
            }
        }, 500);
    };
});
