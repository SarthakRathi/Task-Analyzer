from datetime import date, datetime

def calculate_priority_score(task_data, all_tasks=None):
    """
    Calculates a priority score (0-100+) based on:
    1. Urgency: Days remaining until due date.
    2. Importance: User rating (1-10).
    3. Effort: Estimated hours (lower is better for 'quick wins').
    4. Dependency Impact: Does this task block others?
    
    Args:
        task_data: A dict or object containing task details.
        all_tasks: Optional list of all tasks (needed to calculate dependency impact).
    """
    score = 0
    explanation = []
    
    today = date.today()
    
    def get_attr(obj, key):
        if isinstance(obj, dict):
            return obj.get(key)
        return getattr(obj, key, None)

    title = get_attr(task_data, 'title')
    importance = float(get_attr(task_data, 'importance') or 5)
    hours = float(get_attr(task_data, 'estimated_hours') or 1)
    
    due_date_raw = get_attr(task_data, 'due_date')
    today = date.today()
    
    if due_date_raw:
        try:
            if isinstance(due_date_raw, str):
                due_date = datetime.strptime(due_date_raw, '%Y-%m-%d').date()
            else:
                due_date = due_date_raw
        except ValueError:
            due_date = today
    else:
        from datetime import timedelta
        due_date = today + timedelta(days=7)
        explanation.append("Missing date (defaulted to 7 days)")

    # ---------------------------------------------------------
    # 1. IMPORTANCE SCORE (Weight: High)
    # ---------------------------------------------------------
    importance_score = importance * 10
    score += importance_score
    explanation.append(f"Base importance: {importance_score}")

    # ---------------------------------------------------------
    # 2. URGENCY SCORE (Weight: Variable)
    # ---------------------------------------------------------
    days_until_due = (due_date - today).days
    
    if days_until_due < 0:
        score += 100
        explanation.append(f"OVERDUE by {abs(days_until_due)} days (+100)")

    elif days_until_due == 0:
        score += 50
        explanation.append("Due TODAY (+50)")

    elif days_until_due <= 3:
        urgency_bonus = (4 - days_until_due) * 10
        score += urgency_bonus
        explanation.append(f"Due soon (+{urgency_bonus})")

    else:
        decay = min(days_until_due * 0.5, 20)
        score -= decay
        explanation.append(f"Due in {days_until_due} days (-{decay})")

    # ---------------------------------------------------------
    # 3. EFFORT SCORE (Quick Wins)
    # ---------------------------------------------------------
    if hours <= 2:
        bonus = (3 - hours) * 5  # e.g. 1 hour -> +10 pts
        score += bonus
        explanation.append("Quick win bonus")
    
    # ---------------------------------------------------------
    # 4. DEPENDENCY IMPACT (The 'Bottleneck' Factor)
    # ---------------------------------------------------------
    if all_tasks:
        my_id = get_attr(task_data, 'id')
        if my_id:
            blocked_count = 0
            for t in all_tasks:
                deps = get_attr(t, 'dependencies') or []
                if my_id in deps:
                    blocked_count += 1
            
            if blocked_count > 0:
                dep_bonus = blocked_count * 15
                score += dep_bonus
                explanation.append(f"Blocks {blocked_count} other tasks (+{dep_bonus})")

    # Final Rounding
    return {
        "score": round(score, 1),
        "explanation": "; ".join(explanation)
    }