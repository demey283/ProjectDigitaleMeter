from django.http import JsonResponse
from django.utils import timezone
from .models import P1Meting

def geschiedenis(request):
    grens = timezone.now() - timezone.timedelta(days=7)
    metingen = P1Meting.objects.filter(timestamp__gte=grens).order_by("timestamp").values(
        "timestamp",
        "verbruik_dag", "verbruik_nacht",
        "injectie_dag", "injectie_nacht",
        "vermogen_actueel", "injectie_actueel",
        "gas_verbruik",
    )
    return JsonResponse(list(metingen), safe=False)