from django.db import models

class Task(models.Model):
    title = models.CharField(max_length=200)
    due_date = models.DateField()
    estimated_hours = models.FloatField(help_text="Estimated time in hours")
    
    importance = models.IntegerField(
        choices=[(i, i) for i in range(1, 11)],
        help_text="1 (Low) to 10 (High)"
    )
    
    dependencies = models.ManyToManyField('self', symmetrical=False, blank=True)

    def __str__(self):
        return self.title