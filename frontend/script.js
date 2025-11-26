const API_BASE_URL = 'http://127.0.0.1:8000/api/tasks';
let taskQueue = [];

document.addEventListener('DOMContentLoaded', () => {
    loadTaskDropdown();
    switchTab('manual');
});

function switchTab(tab) {
    document.querySelectorAll('.tab-content').forEach(el => el.style.display = 'none');
    document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
    
    if (tab === 'manual') {
        document.getElementById('taskForm').style.display = 'block';
        document.querySelector('.tab-btn:nth-child(1)').classList.add('active');
        loadTaskDropdown();
    } else {
        document.getElementById('jsonTab').style.display = 'block';
        document.querySelector('.tab-btn:nth-child(2)').classList.add('active');
    }
}

function toggleDropdown() {
    document.getElementById('dependencyList').classList.toggle('visible');
}

async function loadTaskDropdown() {
    const list = document.getElementById('dependencyList');
    const anchor = document.querySelector('.dropdown-check-list .anchor');
    

    try {
        const response = await fetch(`${API_BASE_URL}/list/`);
        if (response.ok) {
            const tasks = await response.json();
            list.innerHTML = '';
            
            if (tasks.length === 0) {
                list.innerHTML = '<li><span style="padding:8px; display:block; color:gray">No existing tasks found</span></li>';
                anchor.innerText = "No Tasks Available";
                return;
            }

            tasks.forEach(task => {
                const li = document.createElement('li');
                li.innerHTML = `
                    <label>
                        <input type="checkbox" class="dep-checkbox" value="${task.id}" onchange="updateAnchorText()"> 
                        <span>${task.title} <small style="color:gray">(ID: ${task.id})</small></span>
                    </label>
                `;
                list.appendChild(li);
            });
            anchor.innerText = "Select Dependencies...";
        }
    } catch (e) {
        console.error("Failed to load tasks", e);
        anchor.innerText = "Error loading tasks";
    }
}

function updateAnchorText() {
    const checked = document.querySelectorAll('.dep-checkbox:checked');
    const anchor = document.querySelector('.dropdown-check-list .anchor');
    if (checked.length > 0) {
        anchor.innerText = `${checked.length} Task(s) Selected`;
    } else {
        anchor.innerText = "Select Dependencies...";
    }
}

async function addToQueue() {
    const title = document.getElementById('title').value;
    const dueDate = document.getElementById('dueDate').value;
    const hours = document.getElementById('hours').value;
    const importance = document.getElementById('importance').value;
    
    const checkboxes = document.querySelectorAll('.dep-checkbox:checked');
    const selectedIds = Array.from(checkboxes).map(cb => parseInt(cb.value));

    if (!title || !dueDate || !hours) {
        alert("Please fill in required fields (Title, Date, Hours)");
        return;
    }

    const task = {
        title: title,
        due_date: dueDate,
        estimated_hours: parseFloat(hours),
        importance: parseInt(importance),
        dependencies: selectedIds 
    };

    const btn = document.querySelector('button[onclick="addToQueue()"]');
    const originalText = btn.innerText;
    btn.innerText = "Saving...";
    btn.disabled = true;

    await saveToDatabase(task);

    taskQueue.push(task);
    updateQueueUI();
    
    document.getElementById('title').value = '';
    document.querySelectorAll('.dep-checkbox').forEach(cb => cb.checked = false);
    updateAnchorText();
    document.getElementById('dependencyList').classList.remove('visible');
    
    await loadTaskDropdown();

    btn.innerText = originalText;
    btn.disabled = false;
}

async function saveToDatabase(task) {
    try {
        const response = await fetch(`${API_BASE_URL}/create/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(task)
        });
        if (!response.ok) alert("Failed to save to DB");
    } catch (e) {
        console.error("Connection error:", e);
    }
}

function fillSampleData() {
    const sampleData = [
        { "id": 1, "title": "Critical Server Crash Fix", "due_date": "2025-11-25", "estimated_hours": 4, "importance": 10, "dependencies": [] },
        { "id": 2, "title": "Update SSL Certificates", "due_date": "2025-11-26", "estimated_hours": 1, "importance": 9, "dependencies": [] },
        { "id": 3, "title": "Fix Typo in Footer", "due_date": "2025-12-01", "estimated_hours": 0.5, "importance": 2, "dependencies": [] },
        { "id": 4, "title": "Database Migration Plan", "due_date": "2025-11-30", "estimated_hours": 6, "importance": 8, "dependencies": [1] },
        { "id": 5, "title": "Refactor User Auth Module", "due_date": "2025-12-10", "estimated_hours": 12, "importance": 7, "dependencies": [] },
        { "id": 6, "title": "Write Unit Tests for API", "due_date": "2025-12-05", "estimated_hours": 3, "importance": 6, "dependencies": [5] },
        { "id": 7, "title": "Team Meeting", "due_date": "2025-11-27", "estimated_hours": 1, "importance": 5, "dependencies": [] },
        { "id": 8, "title": "Design New Logo", "due_date": "2025-12-20", "estimated_hours": 5, "importance": 3, "dependencies": [] },
        { "id": 9, "title": "Documentation Update", "due_date": "2025-11-28", "estimated_hours": 2, "importance": 4, "dependencies": [4] },
        { "id": 10, "title": "Prepare Q4 Report", "due_date": "2026-01-15", "estimated_hours": 8, "importance": 6, "dependencies": [] }
    ];
    document.getElementById('jsonInput').value = JSON.stringify(sampleData, null, 2);
}

async function loadJson() {
    try {
        const raw = document.getElementById('jsonInput').value;
        const parsed = JSON.parse(raw);
        
        if (Array.isArray(parsed)) {
            taskQueue = [...taskQueue, ...parsed];
            updateQueueUI();
            
            const btn = document.querySelector('button[onclick="loadJson()"]');
            btn.innerText = "Bulk Saving...";
            btn.disabled = true;

            try {
                const response = await fetch(`${API_BASE_URL}/bulk-create/`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(parsed)
                });

                if (response.ok) {
                    alert(`Success! Saved ${parsed.length} tasks.`);
                } else {
                    const err = await response.json();
                    alert("Error saving: " + err.error);
                }
            } catch (e) {
                console.error("Connection error:", e);
                alert("Failed to connect to backend");
            }

            btn.innerText = "Process & Save JSON";
            btn.disabled = false;
        }
    } catch (e) {
        alert("Invalid JSON format");
    }
}

async function analyzeTasks() {
    if (taskQueue.length === 0) {
        alert("Queue is empty! Add tasks or Load JSON first.");
        return;
    }

    const strategy = document.getElementById('strategy').value;
    const container = document.getElementById('resultsContainer');
    const resultsSection = document.getElementById('resultsArea');
    
    container.innerHTML = '<p style="text-align:center; color:gray">Calculating priorities...</p>';
    resultsSection.classList.remove('hidden');

    try {
        const response = await fetch(`${API_BASE_URL}/analyze/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                tasks: taskQueue,
                strategy: strategy
            })
        });

        if (!response.ok) throw new Error('API Error');

        const data = await response.json();
        renderResults(data);
    } catch (error) {
        container.innerHTML = `<p style="color:red">Error: ${error.message}</p>`;
    }
}

async function getSuggestions() {
    const container = document.getElementById('resultsContainer');
    const resultsSection = document.getElementById('resultsArea');
    
    container.innerHTML = '<p style="text-align:center; color:gray">Fetching top 3 from Database...</p>';
    resultsSection.classList.remove('hidden');

    try {
        const response = await fetch(`${API_BASE_URL}/suggest/`);
        const data = await response.json();
        renderResults(data);
    } catch (e) {
        container.innerHTML = `<p style="color:red">Error fetching suggestions.</p>`;
    }
}

function renderResults(tasks) {
    const container = document.getElementById('resultsContainer');
    container.innerHTML = '';

    tasks.forEach(task => {
        let colorClass = 'priority-low';
        if (task.score >= 80) colorClass = 'priority-high';
        else if (task.score >= 50) colorClass = 'priority-medium';

        const html = `
            <div class="task-card ${colorClass}">
                <div class="task-info">
                    <h4>${task.title}</h4>
                    <div class="task-meta">
                        <span>📅 ${task.due_date}</span>
                        <span>⏱️ ${task.estimated_hours}h</span>
                        <span>⭐ ${task.importance}/10</span>
                    </div>
                    <div class="explanation">
                        💡 ${task.explanation || "Calculated via strategy"}
                    </div>
                </div>
                <div class="priority-score">
                    ${Math.round(task.score)}
                </div>
            </div>
        `;
        container.innerHTML += html;
    });
}

// ------------------------------------------
// 6. UTILS
// ------------------------------------------
function updateQueueUI() {
    document.getElementById('queueCount').innerText = taskQueue.length;
    const list = document.getElementById('taskList');
    list.innerHTML = taskQueue.map(t => `<li>${t.title}</li>`).join('');
}

function clearQueue() {
    taskQueue = [];
    updateQueueUI();
}