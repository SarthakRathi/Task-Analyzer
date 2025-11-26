let taskQueue = [];

// Tab Switching
function switchTab(tab) {
    document.querySelectorAll('.tab-content').forEach(el => el.style.display = 'none');
    document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
    
    if (tab === 'manual') {
        document.getElementById('taskForm').style.display = 'block';
        document.querySelector('.tab-btn:nth-child(1)').classList.add('active');
    } else {
        document.getElementById('jsonTab').style.display = 'block';
        document.querySelector('.tab-btn:nth-child(2)').classList.add('active');
    }
}

// Add Single Task to Queue
function addToQueue() {
    const title = document.getElementById('title').value;
    const dueDate = document.getElementById('dueDate').value;
    const hours = document.getElementById('hours').value;
    const importance = document.getElementById('importance').value;
    const deps = document.getElementById('dependencies').value;

    if (!title || !dueDate || !hours) {
        alert("Please fill in required fields");
        return;
    }

    const task = {
        id: taskQueue.length + 1,
        title: title,
        due_date: dueDate,
        estimated_hours: parseFloat(hours),
        importance: parseInt(importance),
        dependencies: deps ? deps.split(',').map(d => parseInt(d.trim())) : []
    };

    taskQueue.push(task);
    updateQueueUI();
    
    // Reset form
    document.getElementById('title').value = '';
    document.getElementById('dependencies').value = '';
}

// Load Bulk JSON
function loadJson() {
    try {
        const raw = document.getElementById('jsonInput').value;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
            taskQueue = [...taskQueue, ...parsed];
            updateQueueUI();
            alert(`Loaded ${parsed.length} tasks!`);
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

// CALL THE BACKEND
async function analyzeTasks() {
    const strategy = document.getElementById('strategy').value;
    const container = document.getElementById('resultsContainer');
    const resultsSection = document.getElementById('resultsArea');
    
    container.innerHTML = '<p>Analyzing...</p>';
    resultsSection.classList.remove('hidden');

    try {
        // NOTE: This URL assumes Django runs on port 8000
        const response = await fetch('http://127.0.0.1:8000/api/tasks/analyze/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                tasks: taskQueue,
                strategy: strategy // "Smart Balance", "High Impact", etc.
            })
        });

        if (!response.ok) throw new Error('API Error');

        const data = await response.json();
        renderResults(data);
    } catch (error) {
        container.innerHTML = `<p style="color:red">Error connecting to backend: ${error.message}. <br>Make sure Django is running!</p>`;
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