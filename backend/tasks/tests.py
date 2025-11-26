from django.test import TestCase
from datetime import date, timedelta
from .scoring import calculate_priority_score

class ScoringAlgorithmTests(TestCase):
    def test_overdue_task_score(self):
        """Test that overdue tasks get a massive score boost (Urgency)"""
        yesterday = (date.today() - timedelta(days=1)).strftime('%Y-%m-%d')
        task = {
            'title': 'Overdue Task',
            'due_date': yesterday,
            'importance': 5,
            'estimated_hours': 4
        }
        result = calculate_priority_score(task)
        self.assertTrue(result['score'] > 100, "Overdue tasks should have high scores")

    def test_high_importance_score(self):
        """Test that high importance tasks rank higher than low importance ones"""
        today = date.today().strftime('%Y-%m-%d')
        
        important_task = {
            'title': 'Important', 'due_date': today, 
            'importance': 10, 'estimated_hours': 4
        }
        unimportant_task = {
            'title': 'Unimportant', 'due_date': today, 
            'importance': 1, 'estimated_hours': 4
        }
        
        score_high = calculate_priority_score(important_task)['score']
        score_low = calculate_priority_score(unimportant_task)['score']
        
        self.assertTrue(score_high > score_low, "Importance 10 should outscore Importance 1")

    def test_quick_win_bonus(self):
        """Test that short tasks (< 2 hours) get a 'Quick Win' bonus"""
        future_date = (date.today() + timedelta(days=10)).strftime('%Y-%m-%d')
        
        short_task = {
            'title': 'Short', 'due_date': future_date, 
            'importance': 5, 'estimated_hours': 1
        }
        long_task = {
            'title': 'Long', 'due_date': future_date, 
            'importance': 5, 'estimated_hours': 5
        }
        
        self.assertTrue(
            calculate_priority_score(short_task)['score'] > calculate_priority_score(long_task)['score'],
            "Short tasks should get a bonus"
        )