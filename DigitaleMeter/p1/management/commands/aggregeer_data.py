from django.core.management.base import BaseCommand
from django.utils import timezone
from django.db.models import Avg
from p1.models import P1Meting, P1MetingAggregaat
from datetime import timedelta

class Command(BaseCommand):
    help = "Aggregeert oude P1 data"

    def handle(self, *args, **kwargs):
        nu = timezone.now()

        # 24u - 7 dagen → per 15 minuten
        self.aggregeer(
            van=nu - timedelta(days=7),
            tot=nu - timedelta(hours=24),
            interval_minuten=15,
            resolutie="15min"
        )

        # 7 - 30 dagen → per uur
        self.aggregeer(
            van=nu - timedelta(days=30),
            tot=nu - timedelta(days=7),
            interval_minuten=60,
            resolutie="uur"
        )

        # Ouder dan 30 dagen → per dag
        self.aggregeer(
            van=nu - timedelta(days=365),
            tot=nu - timedelta(days=30),
            interval_minuten=1440,
            resolutie="dag"
        )

        self.stdout.write("Aggregatie klaar.")

    def aggregeer(self, van, tot, interval_minuten, resolutie):
        interval = timedelta(minutes=interval_minuten)
        huidig = van

        while huidig < tot:
            einde = huidig + interval

            # Kijk of dit interval al geaggregeerd is
            if P1MetingAggregaat.objects.filter(timestamp=huidig, resolutie=resolutie).exists():
                huidig = einde
                continue

            metingen = P1Meting.objects.filter(timestamp__gte=huidig, timestamp__lt=einde)

            if metingen.exists():
                gemiddelde = metingen.aggregate(
                    verbruik_dag=Avg("verbruik_dag"),
                    verbruik_nacht=Avg("verbruik_nacht"),
                    injectie_dag=Avg("injectie_dag"),
                    injectie_nacht=Avg("injectie_nacht"),
                    vermogen_actueel=Avg("vermogen_actueel"),
                    injectie_actueel=Avg("injectie_actueel"),
                    gas_verbruik=Avg("gas_verbruik"),
                    spanning_l1=Avg("spanning_l1"),
                    spanning_l2=Avg("spanning_l2"),
                    spanning_l3=Avg("spanning_l3"),
                    stroom_l1=Avg("stroom_l1"),
                    stroom_l2=Avg("stroom_l2"),
                    stroom_l3=Avg("stroom_l3"),
                )

                P1MetingAggregaat.objects.create(
                    timestamp=huidig,
                    resolutie=resolutie,
                    **gemiddelde
                )

                # Ruwe data verwijderen
                metingen.delete()
                self.stdout.write(f"Geaggregeerd: {huidig} → {resolutie}")

            huidig = einde
