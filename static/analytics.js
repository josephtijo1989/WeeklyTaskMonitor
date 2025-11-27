// Fetch and analyze data
let allTasks = [];
let employees = [];
let projects = [];

async function fetchData() {
    try {
        const [tasksRes, employeesRes, projectsRes] = await Promise.all([
            fetch('/api/tasks'),
            fetch('/api/employees'),
            fetch('/api/projects')
        ]);

        allTasks = await tasksRes.json();
        employees = await employeesRes.json();
        projects = await projectsRes.json();

        calculateMetrics();
        createCharts();
        displayInsights();
    } catch (error) {
        console.error('Error fetching data:', error);
    }
}

function calculateMetrics() {
    const total = allTasks.length;
    const completed = allTasks.filter(t => t.completion === 100).length;
    const inProgress = allTasks.filter(t => t.completion > 0 && t.completion < 100).length;
    const avgCompletion = total > 0 ? Math.round(allTasks.reduce((sum, t) => sum + t.completion, 0) / total) : 0;

    document.getElementById('totalTasks').textContent = total;
    document.getElementById('completedTasks').textContent = completed;
    document.getElementById('inProgressTasks').textContent = inProgress;
    document.getElementById('avgCompletion').textContent = avgCompletion + '%';
}

function createCharts() {
    createStatusChart();
    createTrendsChart();
    createEmployeeChart();
    createProjectChart();
}

function createStatusChart() {
    const completed = allTasks.filter(t => t.completion === 100).length;
    const inProgress = allTasks.filter(t => t.completion > 0 && t.completion < 100).length;
    const notStarted = allTasks.filter(t => t.completion === 0).length;

    const ctx = document.getElementById('statusChart').getContext('2d');
    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Completed', 'In Progress', 'Not Started'],
            datasets: [{
                data: [completed, inProgress, notStarted],
                backgroundColor: [
                    '#48bb78',
                    '#ed8936',
                    '#e2e8f0'
                ],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 15,
                        font: {
                            size: 12,
                            family: 'Inter'
                        }
                    }
                }
            }
        }
    });
}

function createTrendsChart() {
    // Group tasks by week
    const weeklyData = {};
    allTasks.forEach(task => {
        const week = task.week || 'Unknown';
        if (!weeklyData[week]) {
            weeklyData[week] = { total: 0, avgCompletion: 0 };
        }
        weeklyData[week].total++;
        weeklyData[week].avgCompletion += task.completion;
    });

    const weeks = Object.keys(weeklyData).sort();
    const taskCounts = weeks.map(w => weeklyData[w].total);
    const avgCompletions = weeks.map(w => Math.round(weeklyData[w].avgCompletion / weeklyData[w].total));

    const ctx = document.getElementById('trendsChart').getContext('2d');
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: weeks,
            datasets: [{
                label: 'Tasks',
                data: taskCounts,
                borderColor: '#4299e1',
                backgroundColor: 'rgba(66, 153, 225, 0.1)',
                tension: 0.4,
                fill: true
            }, {
                label: 'Avg Completion %',
                data: avgCompletions,
                borderColor: '#805ad5',
                backgroundColor: 'rgba(128, 90, 213, 0.1)',
                tension: 0.4,
                fill: true,
                yAxisID: 'y1'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 15,
                        font: {
                            size: 12,
                            family: 'Inter'
                        }
                    }
                }
            },
            scales: {
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    title: {
                        display: true,
                        text: 'Number of Tasks'
                    }
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    title: {
                        display: true,
                        text: 'Completion %'
                    },
                    grid: {
                        drawOnChartArea: false,
                    },
                    max: 100
                }
            }
        }
    });
}

function createEmployeeChart() {
    const employeeStats = {};

    allTasks.forEach(task => {
        const emp = task.employee || 'Unassigned';
        if (!employeeStats[emp]) {
            employeeStats[emp] = { total: 0, totalCompletion: 0 };
        }
        employeeStats[emp].total++;
        employeeStats[emp].totalCompletion += task.completion;
    });

    const employeeNames = Object.keys(employeeStats);
    const taskCounts = employeeNames.map(e => employeeStats[e].total);
    const avgCompletions = employeeNames.map(e =>
        Math.round(employeeStats[e].totalCompletion / employeeStats[e].total)
    );

    const ctx = document.getElementById('employeeChart').getContext('2d');
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: employeeNames,
            datasets: [{
                label: 'Number of Tasks',
                data: taskCounts,
                backgroundColor: 'rgba(66, 153, 225, 0.8)',
                borderColor: '#4299e1',
                borderWidth: 1,
                yAxisID: 'y'
            }, {
                label: 'Avg Completion %',
                data: avgCompletions,
                backgroundColor: 'rgba(72, 187, 120, 0.8)',
                borderColor: '#48bb78',
                borderWidth: 1,
                yAxisID: 'y1'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 15,
                        font: {
                            size: 12,
                            family: 'Inter'
                        }
                    }
                }
            },
            scales: {
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    title: {
                        display: true,
                        text: 'Number of Tasks'
                    }
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    title: {
                        display: true,
                        text: 'Completion %'
                    },
                    grid: {
                        drawOnChartArea: false,
                    },
                    max: 100
                }
            }
        }
    });
}

function createProjectChart() {
    const projectStats = {};

    allTasks.forEach(task => {
        const proj = task.project || 'Unassigned';
        if (!projectStats[proj]) {
            projectStats[proj] = { total: 0, totalCompletion: 0 };
        }
        projectStats[proj].total++;
        projectStats[proj].totalCompletion += task.completion;
    });

    const projectNames = Object.keys(projectStats);
    const avgCompletions = projectNames.map(p =>
        Math.round(projectStats[p].totalCompletion / projectStats[p].total)
    );

    const ctx = document.getElementById('projectChart').getContext('2d');
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: projectNames,
            datasets: [{
                label: 'Average Completion %',
                data: avgCompletions,
                backgroundColor: 'rgba(128, 90, 213, 0.8)',
                borderColor: '#805ad5',
                borderWidth: 1
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                x: {
                    beginAtZero: true,
                    max: 100,
                    title: {
                        display: true,
                        text: 'Completion %'
                    }
                }
            }
        }
    });
}

function displayInsights() {
    displayTopPerformers();
    displayActiveProjects();
    displayUpcomingDeadlines();
}

function displayTopPerformers() {
    const employeeStats = {};

    allTasks.forEach(task => {
        const emp = task.employee || 'Unassigned';
        if (!employeeStats[emp]) {
            employeeStats[emp] = { total: 0, totalCompletion: 0 };
        }
        employeeStats[emp].total++;
        employeeStats[emp].totalCompletion += task.completion;
    });

    const performers = Object.entries(employeeStats)
        .map(([name, stats]) => ({
            name,
            avgCompletion: Math.round(stats.totalCompletion / stats.total),
            taskCount: stats.total
        }))
        .sort((a, b) => b.avgCompletion - a.avgCompletion)
        .slice(0, 5);

    const html = performers.map((p, i) => `
        <div class="list-item">
            <div class="rank">${i + 1}</div>
            <div class="list-item-content">
                <strong>${p.name}</strong>
                <span>${p.taskCount} tasks • ${p.avgCompletion}% avg completion</span>
            </div>
        </div>
    `).join('');

    document.getElementById('topPerformers').innerHTML = html || '<p class="empty-state">No data available</p>';
}

function displayActiveProjects() {
    const projectStats = {};

    allTasks.forEach(task => {
        const proj = task.project || 'Unassigned';
        if (!projectStats[proj]) {
            projectStats[proj] = 0;
        }
        projectStats[proj]++;
    });

    const activeProjects = Object.entries(projectStats)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

    const html = activeProjects.map(p => `
        <div class="list-item">
            <div class="list-item-content">
                <strong>${p.name}</strong>
                <span>${p.count} active tasks</span>
            </div>
        </div>
    `).join('');

    document.getElementById('activeProjects').innerHTML = html || '<p class="empty-state">No data available</p>';
}

function displayUpcomingDeadlines() {
    const today = new Date();
    const upcoming = allTasks
        .filter(task => {
            if (!task.end_date) return false;
            const endDate = new Date(task.end_date);
            const daysUntil = Math.ceil((endDate - today) / (1000 * 60 * 60 * 24));
            return daysUntil >= 0 && daysUntil <= 7 && task.completion < 100;
        })
        .sort((a, b) => new Date(a.end_date) - new Date(b.end_date))
        .slice(0, 5);

    const html = upcoming.map(task => {
        const endDate = new Date(task.end_date);
        const daysUntil = Math.ceil((endDate - today) / (1000 * 60 * 60 * 24));
        return `
            <div class="list-item">
                <div class="list-item-content">
                    <strong>${task.title}</strong>
                    <span>${daysUntil === 0 ? 'Due today' : `Due in ${daysUntil} day${daysUntil > 1 ? 's' : ''}`} • ${task.completion}% complete</span>
                </div>
            </div>
        `;
    }).join('');

    document.getElementById('upcomingDeadlines').innerHTML = html || '<p class="empty-state">No upcoming deadlines</p>';
}

// Initialize
fetchData();
