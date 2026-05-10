#include <WiFi.h>
#include <WebSocketsClient.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <ArduinoJson.h>

const char* ssids[] = {
  "dem",
  "Demey",
  "Demey Muur"
};

const char* passwords[] = {
  "12345678",
  "0479572012",
  "0479572012"
};

WebSocketsClient webSocket;
LiquidCrystal_I2C lcd(0x27, 16, 2);

unsigned long lastUpdate = 0;
unsigned long lastReconnectAttempt = 0;
unsigned long lastPing = 0;

String latestLine1 = "Wachten...";
String latestLine2 = "";
bool wsConnected = false;

void showLCD(String l1, String l2) {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print(l1);
  lcd.setCursor(0, 1);
  lcd.print(l2);
}

void connectWiFi() {
  for (int i = 0; i < 3; i++) {
    Serial.print("Proberen: ");
    Serial.println(ssids[i]);
    WiFi.begin(ssids[i], passwords[i]);
    unsigned long start = millis();
    while (WiFi.status() != WL_CONNECTED && millis() - start < 8000) {
      delay(500);
      Serial.print(".");
    }
    if (WiFi.status() == WL_CONNECTED) {
      Serial.println("\nWiFi verbonden!");
      return;
    }
    Serial.println("\nMislukt");
  }
  Serial.println("Geen WiFi beschikbaar");
}

void webSocketEvent(WStype_t type, uint8_t* payload, size_t length);

void connectWS() {
  webSocket.beginSSL("meter.d-milk.be", 443, "/ws/p1/");
  webSocket.onEvent(webSocketEvent);
}

void webSocketEvent(WStype_t type, uint8_t* payload, size_t length) {
  switch (type) {
    case WStype_CONNECTED:
      wsConnected = true;
      Serial.println("WS verbonden");
      // Stuur identificatie bij verbinding
      webSocket.sendTXT("{\"type\": \"esp32_connect\", \"device\": \"esp32\"}");
      break;

    case WStype_DISCONNECTED:
      wsConnected = false;
      Serial.println("WS weg");
      break;

    case WStype_PONG:
      Serial.println("Pong ontvangen");
      break;

    case WStype_TEXT: {
      String msg = String((char*)payload);
      StaticJsonDocument<1024> doc;
      if (deserializeJson(doc, msg)) return;

      float verbruik = doc["vermogen_actueel"];
      float injectie = doc["injectie_actueel"];

      if (verbruik > 0.1) {
        latestLine1 = "VERBRUIK";
        latestLine2 = String(verbruik, 2) + " kW";
      } else if (injectie > 0.1) {
        latestLine1 = "INJECTIE";
        latestLine2 = String(injectie, 2) + " kW";
      } else {
        latestLine1 = "0 W";
        latestLine2 = "Geen flow";
      }
      break;
    }
  }
}

void setup() {
  Serial.begin(115200);
  lcd.init();
  lcd.backlight();
  showLCD("Start...", "");
  connectWiFi();
  connectWS();
}

void loop() {
  webSocket.loop();
  unsigned long now = millis();

  // LCD updaten
  if (now - lastUpdate > 5000) {
    lastUpdate = now;
    if (!wsConnected) {
      showLCD("VERBINDING", "VERLOREN");
    } else {
      showLCD(latestLine1, latestLine2);
    }
  }

  // Ping sturen elke 30 seconden
  if (wsConnected && now - lastPing > 30000) {
    lastPing = now;
    webSocket.sendPing();
    webSocket.sendTXT("{\"type\":\"heartbeat\",\"device\":\"esp32\",\"id\":\"esp32_1\"}");    
    Serial.println("Ping verstuurd");
  }

  // Reconnect na 15 minuten
  if (!wsConnected && now - lastReconnectAttempt > 900000) {
    lastReconnectAttempt = now;
    Serial.println("Reconnect poging...");
    connectWS();
  }
}