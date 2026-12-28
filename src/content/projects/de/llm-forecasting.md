---
order: 2
kind: Forschungsprojekt · TU Ilmenau
title: Zero-Shot-Zeitreihenprognose mit LLMs
tagline: "Wie oft ist die Prognose eines Sprachmodells für die nächsten 24 Stunden genauer als die Wiederholung des letzten Messwerts?"
description: "Fallstudie Forschungsprojekt: ein FastAPI-Microservice zur LLM-gestützten Prognose von IoT-Sensordaten, evaluiert mit 4 LLMs in 192 Experimenten."
period: 10/2025 – 03/2026
context: TU Ilmenau, SensBee-Plattform für Smart Cities. Note 1,3.
badge: "Note 1,3"
summary: "Ich habe vier Sprachmodelle mit Temperaturmessungen und Besucherzahlen getestet. In 12 von 96 Temperaturtests war der Fehler kleiner als bei der Wiederholung des letzten Messwerts. Bei der Eishalle fiel nur einer von 96 Tests deutlich besser aus."
tags: [Python, FastAPI, LLMs]
flow: [Abrufen, Resampling, Normalisieren, Serialisieren, LLM, Filtern / Aggregieren]
highlight: "Aus diesem negativen Ergebnis entstand das Thema meiner Masterarbeit: Modelle, die nur für Zeitreihen gebaut sind."
stack: [Python, FastAPI, LLMs, IoT-Sensordaten]
links:
  - { label: sensbee_nvp auf GitHub, href: "https://github.com/Ruslanbek0809/sensbee_nvp" }
---

## Problem

Als Prognose für die nächsten 24 Stunden habe ich die zuletzt gemessene Besucherzahl der Eishalle in Ilmenau für jede Viertelstunde übernommen. Wie oft fällt der Fehler kleiner aus, wenn ich ein allgemeines Sprachmodell für die Prognose verwende?

Denselben Vergleich habe ich für die Lufttemperatur in Manebach durchgeführt. Die Messwerte vom Drehkreuz der Eishalle und von der Wetterstation in Manebach stammen von der Smart-City-Plattform SensBee.

## Vorgehen

Für 24 Stunden brauchte ich 96 Werte, einen für jede Viertelstunde. Mein FastAPI-Dienst ruft die Messwerte ab, bringt sie auf ein 15-Minuten-Raster und normiert sie. Ich habe die Zahlen durch Kommas getrennt und das Modell die Reihe fortsetzen lassen. Keines der Modelle habe ich dafür auf den Daten der beiden Sensoren trainiert (Zero-Shot-Prognose). Der Dienst filtert die Antworten und berechnet für jede Viertelstunde den Median der verbleibenden Prognosen.

Für jeden Sensor habe ich acht Einstellungen mit den Messwerten eines Tages getestet. Dieselben acht Einstellungen habe ich mit sieben und mit 14 Tagen wiederholt. So kam ich für ein Modell auf 24 Tests pro Sensor. Die vier Modelle waren Llama-3.3-70B (über die Groq API), GPT-3.5-turbo-instruct, Llama-2-7B und Mistral-7B. Von den 192 Tests entfielen also 96 auf die Temperatur und 96 auf die Besucherzahl.

## Ergebnisse

Bei der Temperatur lag der mittlere absolute Fehler in 12 von 96 Tests unter den 1,115 °C, die ich durch Wiederholen des letzten Messwerts erhielt. Am besten schnitt Llama-2-7B mit sieben Tagen und zehn Prognosen pro Aufruf ab (0,81 °C). Bei 14 Tagen betrug der Fehler für Llama-2-7B 12,2 °C. Hier hatte ich allerdings auch die Standardeinstellungen verwendet. Welchen Anteil die zusätzlichen sieben Tage daran hatten, kann ich aus diesen beiden Tests allein nicht ablesen.

In der Eishalle betrug der mittlere absolute Fehler der Referenz 18,698 Besucher. Nur in einem der 96 Tests war er deutlich kleiner. Mit 14 Tagen kam Llama-3.3-70B auf 7,05 Besucher. Drei weitere Tests fielen geringfügig besser aus als die Referenz.

Auf eine Verbesserung gegenüber dem letzten Messwert konnte ich mich also nicht verlassen. In meiner Masterarbeit untersuche ich deshalb speziell für Zeitreihen vortrainierte Modelle. Für das Forschungsprojekt erhielt ich die Note 1,3.
