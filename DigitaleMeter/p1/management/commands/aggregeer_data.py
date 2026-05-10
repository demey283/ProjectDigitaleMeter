# management/commands/aggregeer_p1.py
from django.core.management.base import BaseCommand
from django.utils import timezone
from django.db.models import Min, Max
from datetime import timedelta
from p1.models import P1Meting, P1MetingAggregaat


class Command(BaseCommand):
    help = "Aggregeert P1 data correct"

    def handle(self, *args, **kwargs):
        nu = timezone.now()

        self.aggregeer(nu - timedelta(hours=24), nu, "1min")
        self.aggregeer(nu - timedelta(days=7), nu, "15min")   # ← tot nu, niet tot gisteren
        self.aggregeer(nu - timedelta(days=30), nu - timedelta(days=7), "uur")
        self.aggregeer(nu - timedelta(days=365), nu - timedelta(days=30), "dag")

        self.stdout.write("Aggregatie klaar")
    # --------------------------
    # FIXED bucket logic
    # --------------------------
    def bucket(self, dt, resolutie):
        if resolutie == "1min":
            return dt.replace(second=0, microsecond=0)
        if resolutie == "15min":
            return dt.replace(minute=(dt.minute // 15) * 15, second=0, microsecond=0)
        if resolutie == "uur":
            return dt.replace(minute=0, second=0, microsecond=0)
        if resolutie == "dag":
            return dt.replace(hour=0, minute=0, second=0, microsecond=0)
        return dt

    # --------------------------
    # FIXED step logic
    # --------------------------
    def stap(self, resolutie):
        if resolutie == "1min":
            return timedelta(minutes=1)
        if resolutie == "15min":
            return timedelta(minutes=15)
        if resolutie == "uur":
            return timedelta(hours=1)
        if resolutie == "dag":
            return timedelta(days=1)

    def aggregeer(self, van, tot, resolutie):
        stap = self.stap(resolutie)
        huidig = van

        while huidig < tot:
            einde = huidig + stap
            bucket_time = self.bucket(huidig, resolutie)

            if P1MetingAggregaat.objects.filter(
                timestamp=bucket_time,
                resolutie=resolutie
            ).exists():
                huidig = einde
                continue

            qs = P1Meting.objects.filter(
                timestamp__gte=huidig,
                timestamp__lt=einde
            )

            if qs.exists():
                print(qs.count())
                agg = qs.aggregate(
                    verbruik_dag_max=Max("verbruik_dag"),
                    verbruik_dag_min=Min("verbruik_dag"),

                    verbruik_nacht_max=Max("verbruik_nacht"),
                    verbruik_nacht_min=Min("verbruik_nacht"),

                    injectie_dag_max=Max("injectie_dag"),
                    injectie_dag_min=Min("injectie_dag"),

                    injectie_nacht_max=Max("injectie_nacht"),
                    injectie_nacht_min=Min("injectie_nacht"),

                    gas_max=Max("gas_verbruik"),
                    gas_min=Min("gas_verbruik"),

                    vermogen_actueel=Max("vermogen_actueel"),
                    injectie_actueel=Max("injectie_actueel"),

                    spanning_l1=Max("spanning_l1"),
                    spanning_l2=Max("spanning_l2"),
                    spanning_l3=Max("spanning_l3"),

                    stroom_l1=Max("stroom_l1"),
                    stroom_l2=Max("stroom_l2"),
                    stroom_l3=Max("stroom_l3"),
                )

                data = {
                    "verbruik_dag": (agg["verbruik_dag_max"] or 0) - (agg["verbruik_dag_min"] or 0),
                    "verbruik_nacht": (agg["verbruik_nacht_max"] or 0) - (agg["verbruik_nacht_min"] or 0),

                    "injectie_dag": (agg["injectie_dag_max"] or 0) - (agg["injectie_dag_min"] or 0),
                    "injectie_nacht": (agg["injectie_nacht_max"] or 0) - (agg["injectie_nacht_min"] or 0),

                    "gas_verbruik": (agg["gas_max"] or 0) - (agg["gas_min"] or 0),

                    "vermogen_actueel": agg["vermogen_actueel"] or 0,
                    "injectie_actueel": agg["injectie_actueel"] or 0,

                    "spanning_l1": agg["spanning_l1"] or 0,
                    "spanning_l2": agg["spanning_l2"] or 0,
                    "spanning_l3": agg["spanning_l3"] or 0,

                    "stroom_l1": agg["stroom_l1"] or 0,
                    "stroom_l2": agg["stroom_l2"] or 0,
                    "stroom_l3": agg["stroom_l3"] or 0,
}
                P1MetingAggregaat.objects.update_or_create(
                    timestamp=bucket_time,
                    resolutie=resolutie,
                    defaults=data
                )

                self.stdout.write(f"{resolutie} → {bucket_time}")

            huidig = einde