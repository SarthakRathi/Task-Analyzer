from django.urls import path
from . import views

urlpatterns = [
    path('analyze/', views.analyze_tasks, name='analyze_tasks'),
    path('create/', views.create_task, name='create_task'),
    path('suggest/', views.suggest_tasks, name='suggest_tasks'),
    path('bulk-create/', views.bulk_create_tasks, name='bulk_create_tasks'),
    path('list/', views.get_tasks, name='get_tasks'),
]