from django.http import JsonResponse
from datetime import timedelta
from .models import P1MetingAggregaat
import subprocess
from django.utils import timezone
import datetime

def geschiedenis(request):
    periode = request.GET.get("periode", "dag")
    nu = timezone.now()

    mapping = {
        "dag": (timedelta(hours=24), "1min"),
        "week": (timedelta(days=7), "15min"),
        "maand": (timedelta(days=30), "uur"),
        "jaar": (timedelta(days=365), "dag"),
    }

    if periode not in mapping:
        return JsonResponse({"error": "Ongeldige periode"}, status=400)

    van_delta, resolutie = mapping[periode]
    van = nu - van_delta

    data = list(P1MetingAggregaat.objects.filter(
        timestamp__gte=van,
        resolutie=resolutie
    ).order_by("timestamp").values())

    if not data:
        return JsonResponse([], safe=False)

    # Normaliseer cumulatieve velden relatief aan het eerste datapunt
    eerste = data[0]
    velden = ["verbruik_dag", "verbruik_nacht", "injectie_dag", "injectie_nacht", "gas_verbruik"]

    for rij in data:
        for veld in velden:
            rij[veld] = round((rij[veld] or 0) - (eerste[veld] or 0), 3)

    return JsonResponse(data, safe=False)
def pi_status(request):
    try:
        temp_raw = subprocess.check_output(["vcgencmd", "measure_temp"]).decode()
        temp = float(temp_raw.replace("temp=", "").replace("'C\n", ""))
    except:
        temp = None

    return JsonResponse({
        "online": True,
        "temperatuur": temp,
        "timestamp": timezone.now().isoformat(),
    })

def apparaten_status(request):
    from p1.consumers import verbonden_apparaten

    grens = timezone.now() - datetime.timedelta(seconds=30)

    esp32_online = any(
        info["device"] == "esp32" and info["laatste_ping"] >= grens
        for info in verbonden_apparaten.values()
    )

    return JsonResponse({
        "esp32_online": esp32_online,
        "apparaten": [
            {
                "device": info["device"],
                "laatste_ping": info["laatste_ping"].isoformat(),
            }
            for info in verbonden_apparaten.values()
        ]
    })