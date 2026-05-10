# models.py
from django.db import models


class P1Meting(models.Model):
    timestamp = models.DateTimeField(auto_now_add=True)

    verbruik_dag = models.FloatField(default=0)
    verbruik_nacht = models.FloatField(default=0)
    injectie_dag = models.FloatField(default=0)
    injectie_nacht = models.FloatField(default=0)

    vermogen_actueel = models.FloatField(default=0)
    injectie_actueel = models.FloatField(default=0)

    vermogen_l1 = models.FloatField(default=0)
    vermogen_l2 = models.FloatField(default=0)
    vermogen_l3 = models.FloatField(default=0)
    injectie_l1 = models.FloatField(default=0)
    injectie_l2 = models.FloatField(default=0)
    injectie_l3 = models.FloatField(default=0)

    spanning_l1 = models.FloatField(default=0)
    spanning_l2 = models.FloatField(default=0)
    spanning_l3 = models.FloatField(default=0)

    stroom_l1 = models.FloatField(default=0)
    stroom_l2 = models.FloatField(default=0)
    stroom_l3 = models.FloatField(default=0)

    gas_verbruik = models.FloatField(default=0)
    tariefcode = models.CharField(max_length=10, blank=True, null=True)

    class Meta:
        ordering = ["-timestamp"]

class P1MetingAggregaat(models.Model):
    timestamp = models.DateTimeField()
    resolutie = models.CharField(max_length=10)  # 1min, 15min, uur, dag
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
        unique_together = ["timestamp", "resolutie"]
        ordering = ["timestamp"]