---
order: 1
wide: true
kind: Masterarbeit · TU Ilmenau
title: Evaluating Pretrained Time Series Foundation Models for Smart City Sensor Forecasting
tagline: Schlagen vortrainierte Prognosemodelle trainierte Baselines auf lückenhaften Sensordaten einer Stadt?
description: "Fallstudie Masterarbeit: sechs vortrainierte Foundation Models für Zeitreihen gegen trainierte Baselines auf echten Smart-City-Sensordaten, Zero-Shot und feinabgestimmt."
period: 09/2026 – 03/2027
context: TU Ilmenau, Fachgebiet Datenbanken und Informationssysteme (Databases and Information Systems Group). Einzelarbeit. Noch keine Note.
badge: In Arbeit
summary: "Ich vergleiche sechs vortrainierte Zeitreihenmodelle mit trainierten Baselines auf echten Sensordaten. Im vorläufigen Pilot senkte Chronos-2 den 24-h-Fehler gegenüber der saisonal-naiven Referenz um rund 29 %. Die Werte können sich noch ändern."
tags: [Python, PyTorch, Chronos-2, FastAPI, Docker, HPC]
figures:
  - { label: Vortrainierte Modelle, value: "6" }
  - { label: Rollierende Prognosen, value: "1.000+ / Modell" }
  - { label: Rechenleistung, value: "4× A100" }
  - { label: Antwortzeit des Dienstes, value: "0,5–1,7 s" }
chart:
  title: 24-h-Fehler gegenüber der saisonal-naiven Referenz
  bars:
    - { label: Saisonal-naive Referenz, percent: 100, value: "100 %" }
    - { label: Beste trainierte Baseline, percent: 82, value: "−18 %" }
    - { label: Chronos-2, percent: 71, value: "−29 %", accent: true }
  note: Kürzer ist besser. Vorläufiger Pilot, die Werte können sich noch ändern.
highlight: "In der vorläufigen Pilotstudie lagen 70–74 % der Messwerte in den 80-%-Intervallen. Nach der Rekalibrierung waren es 80 %. Die Werte können sich noch ändern."
stack: [Python, PyTorch, Chronos-2, TimesFM-2.5, Moirai-2, DeepAR, PatchTST, FastAPI, Docker, Linux, HPC, SSH]
links: []
---

## Problem

Von manchen Sensoren in einer Stadt liegen erst seit Kurzem Messwerte vor. Aber auch bei einem Sensor, der schon lange in Betrieb ist, kann durch einen Ausfall eine Lücke in der Messreihe entstehen.

Ein Foundation Model für Zeitreihen wurde bereits mit vielen Datensätzen trainiert. In meiner Masterarbeit untersuche ich, wie gut es die Messwerte ohne weiteres Training vorhersagt (Zero-Shot-Prognose). Zum Vergleich trainiere ich andere Modelle auf den Sensordaten der Stadt.

## Vorgehen

Für jedes der sechs vortrainierten Modelle, darunter Chronos-2 und TimesFM-2.5, wiederhole ich den Vergleich, nachdem ich es auf den Sensordaten weitertrainiert habe. So kann ich die Prognosen vor und nach dem Fine-Tuning vergleichen. Als Vergleichsmodelle verwende ich statistische Verfahren, Boosting und Deep Learning.

Mit jeder Prognose verschiebt sich der Zeitpunkt, ab dem die Messwerte vorhergesagt werden. Auf diese Weise erhalte ich für jedes Modell über 1.000 Prognosen. Ich untersuche auch, wie sich Messlücken und Ausfälle auswirken. Die Berechnungen laufen auf vier NVIDIA A100.

Die vorhergesagten Quantile bewerte ich mit dem Quantile Loss. Unterschiede in der Prognosegenauigkeit prüfe ich mit Diebold-Mariano-Tests. Da ich mehrere Vergleiche durchführe, verwende ich die Holm-Korrektur. Das Testprotokoll habe ich vor der konfirmatorischen Untersuchung festgelegt.

## Ergebnisse

Die folgenden Zahlen stammen aus einer vorläufigen Pilotstudie. Die Arbeit ist noch nicht abgeschlossen und die Werte können sich ändern.

In 30 von 30 Tests schnitten die sechs vortrainierten Modelle besser ab als die saisonal-naive Referenz. Diese wiederholt den letzten saisonalen Zyklus. Bei der Prognose für die nächsten 24 Stunden lag der Fehler von Chronos-2 um 29 % unter dem der Referenz. Beim besten der zum Vergleich trainierten Modelle waren es 18 %.

Wie oft lag der Messwert im Prognoseintervall? Bei einem 80-%-Intervall würde ich das für etwa 80 von 100 Messwerten erwarten. In der Pilotstudie waren es nur 70–74 %, nach der Rekalibrierung 80 %.

Ein FastAPI-Dienst liefert die Prognose mit dem 80-%-Intervall in 0,5–1,7 Sekunden.
