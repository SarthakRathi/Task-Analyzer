import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from datetime import datetime
from .models import Task
from .scoring import calculate_priority_score
from django.db import transaction

@csrf_exempt
def analyze_tasks(request):
    """
    POST /api/tasks/analyze/
    Stateless: Accepts JSON list -> Returns sorted list (Does NOT save to DB).
    """
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            tasks = data.get('tasks', [])
            strategy = data.get('strategy', 'smart')
            
            analyzed_tasks = []
            for task in tasks:
                result = calculate_priority_score(task, all_tasks=tasks)
                
                # Apply strategy overrides
                if strategy == 'fastest':
                    result['score'] = 100 - (task.get('estimated_hours', 10) * 10)
                    result['explanation'] = "Strategy: Fastest Wins"
                elif strategy == 'impact':
                    result['score'] = task.get('importance', 1) * 10
                    result['explanation'] = "Strategy: High Impact"
                elif strategy == 'deadline':
                    result['score'] = 100 
                    result['explanation'] = "Strategy: Deadline Driven"
                
                task['score'] = result['score']
                task['explanation'] = result['explanation']
                analyzed_tasks.append(task)
            
            analyzed_tasks.sort(key=lambda x: x['score'], reverse=True)
            return JsonResponse(analyzed_tasks, safe=False)
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)
    return JsonResponse({'error': 'POST required'}, status=405)

@csrf_exempt
def create_task(request):
    """
    POST /api/tasks/create/
    Saves a single task and links its dependencies.
    """
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            
            # 1. Create the task
            task = Task.objects.create(
                title=data['title'],
                due_date=data['due_date'],
                estimated_hours=float(data['estimated_hours']),
                importance=int(data['importance'])
            )

            # 2. Link Dependencies (if any provided)
            # The frontend sends a list of IDs, e.g., [1, 5, 8]
            dependency_ids = data.get('dependencies', [])
            if dependency_ids:
                # Filter to ensure we only try to add valid existing IDs
                valid_deps = Task.objects.filter(id__in=dependency_ids)
                task.dependencies.set(valid_deps)
            
            return JsonResponse({'id': task.id, 'message': 'Task saved successfully'})
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)
    return JsonResponse({'error': 'POST required'}, status=405)

@csrf_exempt
def bulk_create_tasks(request):
    """
    POST /api/tasks/bulk-create/
    Saves tasks and correctly links dependencies using a Temporary ID Map.
    """
    if request.method == 'POST':
        try:
            tasks_data = json.loads(request.body)
            
            # 1. Validation
            if not isinstance(tasks_data, list):
                return JsonResponse({'error': 'Expected a list of tasks'}, status=400)

            # Map to store: { JSON_ID : REAL_DB_OBJECT }
            # Example: { 1: <Task: Fix Bug (ID: 55)>, 2: <Task: Design (ID: 56)> }
            id_map = {}
            created_tasks = []

            # -------------------------------------------------------
            # PASS 1: Create Tasks & Build Map (Ignore Dependencies)
            # -------------------------------------------------------
            with transaction.atomic():  # Ensures all-or-nothing safety
                for data in tasks_data:
                    # Create and Save (to get the real DB ID)
                    task = Task.objects.create(
                        title=data.get('title', 'Untitled'),
                        due_date=data.get('due_date', '2025-01-01'), # Add logic for defaults if needed
                        estimated_hours=float(data.get('estimated_hours', 1)),
                        importance=int(data.get('importance', 5))
                    )
                    
                    # Store the mapping if the JSON provided an ID
                    temp_id = data.get('id')
                    if temp_id is not None:
                        id_map[temp_id] = task
                    
                    created_tasks.append(data)

                # -------------------------------------------------------
                # PASS 2: Link Dependencies
                # -------------------------------------------------------
                for data in tasks_data:
                    temp_id = data.get('id')
                    dependencies = data.get('dependencies', [])
                    
                    # If this task had an ID and has deps, we can link them
                    if temp_id in id_map and dependencies:
                        current_real_task = id_map[temp_id]
                        
                        # Find the REAL objects for the dependencies
                        real_dependency_objects = []
                        for dep_temp_id in dependencies:
                            if dep_temp_id in id_map:
                                real_dependency_objects.append(id_map[dep_temp_id])
                        
                        # Set the Many-to-Many relationship
                        if real_dependency_objects:
                            current_real_task.dependencies.set(real_dependency_objects)

            return JsonResponse({'message': f'Successfully saved {len(created_tasks)} tasks with dependencies linked.'})

        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)

    return JsonResponse({'error': 'POST required'}, status=405)

def get_tasks(request):
    """
    GET /api/tasks/list/
    Returns a simple list of all tasks (ID and Title only) for dropdowns.
    """
    if request.method == 'GET':
        # Use .values() to fetch only what we need (faster than fetching full objects)
        tasks = list(Task.objects.values('id', 'title'))
        return JsonResponse(tasks, safe=False)
    return JsonResponse({'error': 'GET required'}, status=405)

def suggest_tasks(request):
    """
    GET /api/tasks/suggest/
    Fetches ALL tasks from DB, scores them, and returns the top 3.
    """
    if request.method == 'GET':
        db_tasks = Task.objects.all()
        scored_tasks = []

        # Convert DB objects to dict format for the scoring algorithm
        task_list_for_algo = []
        for t in db_tasks:
            task_list_for_algo.append({
                'id': t.id,
                'title': t.title,
                'due_date': t.due_date, # Date object
                'estimated_hours': t.estimated_hours,
                'importance': t.importance,
                'dependencies': [d.id for d in t.dependencies.all()]
            })

        # Score them
        for t_dict in task_list_for_algo:
            result = calculate_priority_score(t_dict, all_tasks=task_list_for_algo)
            t_dict['score'] = result['score']
            t_dict['explanation'] = result['explanation']
            scored_tasks.append(t_dict)

        # Sort and take top 3
        scored_tasks.sort(key=lambda x: x['score'], reverse=True)
        top_3 = scored_tasks[:3]

        return JsonResponse(top_3, safe=False)
    return JsonResponse({'error': 'GET required'}, status=405)