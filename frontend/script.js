let taskQueue = [];
const API_BASE_URL = 'http://127.0.0.1:8000/api/tasks';

// Tab Switching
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
    const list = document.getElementById('dependencyList');
    list.classList.toggle('visible');
}

async function loadTaskDropdown() {
    const list = document.getElementById('dependencyList');
    const anchor = document.querySelector('.dropdown-check-list .anchor');
    
    anchor.innerText = "Loading...";

    try {
        const response = await fetch(`${API_BASE_URL}/list/`);
        if (response.ok) {
            const tasks = await response.json();
            
            list.innerHTML = ''; // Clear current
            
            if (tasks.length === 0) {
                list.innerHTML = '<li><span style="padding:5px">No existing tasks found</span></li>';
                anchor.innerText = "No Tasks Available";
                return;
            }

            // Create Checkboxes
            tasks.forEach(task => {
                const li = document.createElement('li');
                li.innerHTML = `
                    <label>
                        <input type="checkbox" class="dep-checkbox" value="${task.id}" onchange="updateAnchorText()"> 
                        ${task.title} (ID: ${task.id})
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
        alert("Please fill in required fields");
        return;
    }

    const task = {
        title: title,
        due_date: dueDate,
        estimated_hours: parseFloat(hours),
        importance: parseInt(importance),
        dependencies: selectedIds 
    };

    taskQueue.push(task);
    updateQueueUI();
    await saveToDatabase(task);
    
    document.getElementById('title').value = '';
    document.querySelectorAll('.dep-checkbox').forEach(cb => cb.checked = false);
    updateAnchorText();
    document.getElementById('dependencyList').classList.remove('visible');
    await loadTaskDropdown(); 
}

// Load Bulk JSON
async function loadJson() {
    try {
        const raw = document.getElementById('jsonInput').value;
        const parsed = JSON.parse(raw);
        
        if (Array.isArray(parsed)) {
            // Update UI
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
                    alert(`Success! Saved ${parsed.length} tasks in one go.`);
                } else {
                    const err = await response.json();
                    alert("Error saving: " + err.error);
                }
            } catch (e) {
                console.error("Connection error:", e);
                alert("Failed to connect to backend");
            }
            // -------------------------------

            btn.innerText = "Load JSON";
            btn.disabled = false;
        }
    } catch (e) {
        alert("Invalid JSON format");
    }
}

function updateQueueUI() {
    document.getElementById('queueCount').innerText = taskQueue.length;
    const list = document.getElementById('taskList');
    list.innerHTML = taskQueue.map(t => `<li>${t.title} (Due: ${t.due_date})</li>`).join('');
}

async function analyzeTasks() {
    const strategy = document.getElementById('strategy').value;
    const container = document.getElementById('resultsContainer');
    const resultsSection = document.getElementById('resultsArea');

    if (taskQueue.length === 0) {
        alert("Please add tasks to the queue or load JSON before analyzing.");
        return;
    }
    
    container.innerHTML = '<p>Analyzing...</p>';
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
        container.innerHTML = `<p style="color:red">Error connecting to backend: ${error.message}. <br>Make sure Django is running!</p>`;
    }
}

async function saveToDatabase(task) {
    try {
        const response = await fetch(`${API_BASE_URL}/create/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(task)
        });
        if (response.ok) {
            console.log("Task saved to DB");
        } else {
            alert("Failed to save to DB");
        }
    } catch (e) {
        console.error("Connection error:", e);
    }
}

async function getSuggestions() {
    const container = document.getElementById('resultsContainer');
    const resultsSection = document.getElementById('resultsArea');
    
    container.innerHTML = '<p>Fetching top 3 from DB...</p>';
    resultsSection.classList.remove('hidden');

    try {
        const response = await fetch('http://127.0.0.1:8000/api/tasks/suggest/');
        const data = await response.json();
        renderResults(data);
    } catch (e) {
        alert("Error fetching suggestions");
    }
}

function renderResults(tasks) {
    const container = document.getElementById('resultsContainer');
    container.innerHTML = '';

    tasks.forEach(task => {
        // Determine color class based on priority score (assuming 0-100 scale)
        let colorClass = 'priority-low';
        if (task.score > 70) colorClass = 'priority-high';
        else if (task.score > 40) colorClass = 'priority-medium';

        const html = `
            <div class="task-card ${colorClass}">
                <div class="task-info">
                    <h4>${task.title}</h4>
                    <div class="task-meta">
                        Due: ${task.due_date} | Effort: ${task.estimated_hours}h | Imp: ${task.importance}/10
                    </div>
                    <div class="explanation">
                        💡 ${task.explanation || "Calculated via " + task.strategy}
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

document.addEventListener('DOMContentLoaded', () => {
    loadTaskDropdown();
    switchTab('manual');
});