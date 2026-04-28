# views.py
from django.http import JsonResponse
from django.utils import timezone
from datetime import timedelta
from .models import P1Meting, P1MetingAggregaat

def geschiedenis(request):
    periode = request.GET.get("periode", "dag")
    nu = timezone.now()

    if periode == "dag":
        # Laatste 24u — ruwe data
        van = nu - timedelta(hours=24)
        metingen = P1Meting.objects.filter(timestamp__gte=van)

    elif periode == "week":
        # Laatste 7 dagen — 15min aggregaat
        van = nu - timedelta(days=7)
        metingen = P1MetingAggregaat.objects.filter(
            timestamp__gte=van,
            resolutie="15min"
        )

    elif periode == "maand":
        # Laatste 30 dagen — uur aggregaat
        van = nu - timedelta(days=30)
        metingen = P1MetingAggregaat.objects.filter(
            timestamp__gte=van,
            resolutie="uur"
        )

    elif periode == "jaar":
        # Laatste 365 dagen — dag aggregaat
        van = nu - timedelta(days=365),
        metingen = P1MetingAggregaat.objects.filter(
            timestamp__gte=van,
            resolutie="dag"
        )

    else:
        return JsonResponse({"error": "Ongeldige periode"}, status=400)

    return JsonResponse(list(metingen.values()), safe=False)