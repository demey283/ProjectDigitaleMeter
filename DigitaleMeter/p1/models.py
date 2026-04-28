# models.py
from django.db import models

class P1Meting(models.Model):
    timestamp = models.DateTimeField(auto_now_add=True)

    # Verbruik
    verbruik_dag = models.FloatField(default=0)
    verbruik_nacht = models.FloatField(default=0)
    injectie_dag = models.FloatField(default=0)
    injectie_nacht = models.FloatField(default=0)

    # Actueel
    vermogen_actueel = models.FloatField(default=0)
    injectie_actueel = models.FloatField(default=0)

    # Fases
    spanning_l1 = models.FloatField(default=0)
    spanning_l2 = models.FloatField(default=0)
    spanning_l3 = models.FloatField(default=0)
    stroom_l1 = models.FloatField(default=0)
    stroom_l2 = models.FloatField(default=0)
    stroom_l3 = models.FloatField(default=0)
    vermogen_l1 = models.FloatField(default=0)
    vermogen_l2 = models.FloatField(default=0)
    vermogen_l3 = models.FloatField(default=0)
    injectie_l1 = models.FloatField(default=0)
    injectie_l2 = models.FloatField(default=0)
    injectie_l3 = models.FloatField(default=0)

    # Gas
    gas_verbruik = models.FloatField(default=0)

    # Tarief
    tariefcode = models.CharField(max_length=10, blank=True, null=True)

    class Meta:
        ordering = ["-timestamp"]

    def __str__(self):
        return f"Meting {self.timestamp}"
    
class P1MetingAggregaat(models.Model):
    timestamp = models.DateTimeField()
    resolutie = models.CharField(max_length=10)  # 15min, uur, dag

    verbruik_dag = models.FloatField(default=0)
    verbruik_nacht = models.FloatField(default=0)
    injectie_dag = models.FloatField(default=0)
    injectie_nacht = models.FloatField(default=0)
    vermogen_actueel = models.FloatField(default=0)
    injectie_actueel = models.FloatField(default=0)
    gas_verbruik = models.FloatField(default=0)
    spanning_l1 = models.FloatField(default=0)
    spanning_l2 = models.FloatField(default=0)
    spanning_l3 = models.FloatField(default=0)
    stroom_l1 = models.FloatField(default=0)
    stroom_l2 = models.FloatField(default=0)
    stroom_l3 = models.FloatField(default=0)

    class Meta:
        ordering = ["timestamp"]
        unique_together = ["timestamp", "resolutie"]

    def __str__(self):
        return f"{self.resolutie} - {self.timestamp}"