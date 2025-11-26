# Smart Task Analyzer 🧠

**Singularium Internship Assessment - Software Development Intern**

A full-stack task management system that intelligently prioritizes work. It uses a custom scoring algorithm to balance urgency, importance, effort, and dependency constraints, helping users focus on what actually matters.

---

## 🚀 Features

- **Intelligent Prioritization:** Tasks are scored and sorted dynamically based on a weighted algorithm.
- **Dual Mode:**
  - **Analyzer (Stateless):** Instantly analyze JSON data or manual inputs without saving to the database.
  - **Suggester (Stateful):** Fetch the "Top 3" tasks directly from the persistent database.
- **Dependency Tracking:**
  - Identifies "Bottleneck" tasks (tasks that block others) and prioritizes them.
  - Smart Bulk Import handles resolving dependencies even when IDs are temporary.
- **Sorting Strategies:** Toggle between "Smart Balance," "Fastest Wins," "High Impact," and "Deadline Driven" modes.
- **Robust Input Handling:**
  - **Checkbox Dropdown:** User-friendly multi-select for linking dependencies.
  - **Sample Data Loader:** One-click population of test scenarios.

---

## 🛠️ Tech Stack

- **Backend:** Python 3.10+, Django 4.0+
- **Frontend:** Vanilla JavaScript (ES6+), HTML5, CSS3
- **Database:** SQLite (Default Django configuration)
- **Testing:** Django `unittest` framework

---

## ⚙️ Setup Instructions

### 1. Backend Setup

Navigate to the `backend` directory.

```bash
cd backend

# 1. Create and activate virtual environment (Recommended)
python -m venv venv

# Windows:
venv\Scripts\activate

# Mac/Linux:
source venv/bin/activate

# 2. Install dependencies
pip install django django-cors-headers

# 3. Apply database migrations
python manage.py makemigrations
python manage.py migrate

# 4. Run the development server
python manage.py runserver
```

### 2. Frontend Setup

The frontend is built to be lightweight and server-independent.

- Navigate to the `frontend` directory.
- Open `index.html` in any modern web browser (Chrome, Firefox, Edge).
- Ensure the backend is running on `http://127.0.0.1:8000`.

---

## 🧠 Algorithm Explanation

The core of this application is the `calculate_priority_score` function found in `backend/tasks/scoring.py`. The algorithm uses a weighted scoring system (0-200+ scale) to determine task priority.

The logic is broken down into four distinct factors:

### 1. Urgency (The "Rescue" Factor)

We treat time as the most critical resource.

- **Overdue Tasks:** If `days_until_due < 0`, the task receives a massive +100 point "Rescue Bonus." This ensures overdue items always float to the top.
- **Due Today:** Receives a +50 point bonus.
- **Approaching Deadlines:** Tasks due within 3 days receive a scaled bonus (e.g., due tomorrow gets more points than due in 3 days).
- **Long-term Tasks:** A slight decay penalty is applied to tasks due far in the future to prevent them from cluttering the top of the list.

### 2. Importance (The User Weight)

We respect the user's judgment. The user-provided rating (1-10) is multiplied by 10.

**Example:** An importance of 10 adds 100 points to the base score, making it a dominant factor alongside urgency.

### 3. Effort (The "Quick Win" Psychology)

To help users build momentum, we prioritize low-effort tasks.

Tasks estimated to take < 2 hours receive a "Quick Win" bonus (up to 15 points). This encourages clearing small items quickly before tackling large projects.

### 4. Dependency Impact (Bottleneck Detection)

This is the most advanced part of the logic. A task's score is boosted if other tasks depend on it.

- For every task that lists Task A as a dependency, Task A receives a +15 point "Bottleneck Bonus."
- **Why?** Even if Task A is low importance, if it blocks 3 high-priority tasks, Task A effectively becomes high priority.

---

## 📐 Design Decisions & Trade-offs

### 1. Two-Pass Bulk Import Strategy

**The Problem:** When uploading a JSON list, Task B might depend on Task A (ID: 1), but Task A hasn't been saved to the database yet, so the ID is invalid.

**The Solution:** I implemented a custom `bulk_create_tasks` view that uses a Two-Pass approach:

- **Pass 1:** Create all tasks in the database and map their temporary JSON IDs to their new real Database IDs.
- **Pass 2:** Iterate through the list again, using the map to link the correct dependencies.

**Trade-off:** This is slightly slower than a raw SQL INSERT, but it provides a much better user experience by handling complex relationships automatically.

### 2. Runtime Scoring vs. Stored Scores

**Decision:** I chose not to save the priority score in the database.

**Reasoning:** Priority is temporal. A task's score changes every day as the due date gets closer. If we stored the score, we would need a background cron job to re-calculate it daily. Calculating it at runtime (in `scoring.py`) ensures the data is always 100% accurate to the current second.

### 3. Stateless "Analyze" vs. Stateful "Suggest"

The API splits into two distinct workflows:

- `/analyze/` is stateless. It accepts raw JSON and returns it sorted. This is perfect for "What if" scenarios where the user doesn't want to clutter their database.
- `/suggest/` is stateful. It reads from the DB. This separation gives the user flexibility.

---

## ⏱️ Time Breakdown

- **Project Setup & Architecture:** 15 mins
- **Backend (Models & Views):** 30 mins
- **Algorithm Implementation:** 30 mins
- **Frontend (UI & API Integration):** 1 hours
- **Refinement (Bulk Import logic, UX Polish):** 1 hour
- **Documentation & Testing:** 30 mins

**Total Time:** ~3.75 Hours

---

## 🏆 Bonus Challenges Completed

- **Dependency Handling:** Implemented "Bottleneck Detection" in the scoring algorithm.
- **Unit Tests:** Added strict unit tests in `tests.py` to verify the scoring logic (Urgency, Importance, Effort).
- **UX Improvements:**
  - Built a custom Checkbox Dropdown to make selecting dependencies intuitive.
  - Added a Sample Data Loader for instant testing.
- **Bulk Import Intelligence:** Handled ID mapping during bulk creation.

---

## 🔮 Future Improvements

- **Authentication:** Add User Login so tasks are private to each user.
- **Cycle Detection:** Add a graph algorithm to detect and prevent circular dependencies (e.g., A blocks B, B blocks A).
- **Eisenhower Matrix:** Visualize tasks in a 2D grid (Urgent vs. Important) on the frontend.
