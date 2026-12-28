---
order: 3
kind: Gruppenstudien · TU Ilmenau
title: LLM-Agent für die Hardware-Verifikation
tagline: "Ein LLM-Agent schreibt die Testbench. Drei weitere Agenten prüfen die Ausgangswerte der Schaltung."
description: "Ein Agent in Python und LangGraph schreibt SystemVerilog-Testbenches. Drei Agenten prüfen die Ausgangswerte anhand der Spezifikation. Der Hauptagent entscheidet."
period: 04/2026 – 08/2026
context: "TU Ilmenau, Team aus 3 Personen. Ich habe an allen Teilen des Agenten mitgearbeitet: Entwurf, Implementierung und Evaluation."
badge: Team aus 3
summary: "Unser Agent schreibt SystemVerilog-Testbenches. Drei weitere Agenten stimmen darüber ab, ob die Ausgangswerte der Spezifikation entsprechen. Der Hauptagent entscheidet. Wir haben den Agenten an VerilogEval-Entwürfen mit eingebauten Fehlern getestet."
tags: [Python, LangGraph, SystemVerilog]
flow: [Agent schreibt Testbench, 3 Prüfer stimmen ab, Mutation Testing]
highlight: "Wir haben einen Fehler nur mitgezählt, wenn ihn die offizielle Testbench von VerilogEval erkannt hat. Übersahen beide Testbenches den Fehler, ging er nicht in die Auswertung ein."
stack: [Python, LangGraph, SystemVerilog, VerilogEval, Mutation Testing]
links:
  - { label: hw-verif-agent auf GitHub, href: "https://github.com/Ruslanbek0809/hw-verif-agent" }
---

## Problem

Eine Testbench kann einen fehlerfreien Schaltungsentwurf akzeptieren und trotzdem einen Fehler übersehen, wenn man ihn in denselben Entwurf einbaut. Wie konnten wir feststellen, welche Fehler die von unserem Sprachmodell erzeugten SystemVerilog-Testbenches erkennen?

## Vorgehen

Wir haben den Agenten zu dritt in Python mit LangGraph entwickelt. Ich habe am Entwurf, an der Implementierung und an der Auswertung mitgearbeitet.

Anhand der Spezifikation erstellt der Hauptagent einen Testplan und schreibt eine Testbench. Diese legt in der Simulation Eingangswerte an die Schaltung an. Der Agent hält die Eingangs- und die zugehörigen Ausgangswerte in einer Tabelle fest.

Drei weitere Agenten schreiben jeweils ein Python-Programm zur Prüfung der Ausgangswerte. Dafür steht ihnen nur die Spezifikation zur Verfügung. Den Quellcode der Schaltung bekommt keiner der drei zu sehen. Sie stimmen darüber ab, ob die Ausgangswerte der Spezifikation entsprechen. Die endgültige Entscheidung trifft der Hauptagent.

## Ergebnisse

An den Schaltungsentwürfen aus VerilogEval konnten wir prüfen, ob der Agent bei einem korrekten Entwurf einen Fehler meldet. Um herauszufinden, welche Fehler er übersieht, haben wir die Testbench auch auf veränderte Versionen des Entwurfs angewendet. Ein Skript baut dazu nach festen Regeln jeweils einen Fehler ein. Eine solche Version heißt Mutant.

Für die Auswertung eines Entwurfs haben wir einen Mutanten nur dann mitgezählt, wenn auch die offizielle Testbench von VerilogEval den Fehler erkannt hat. Übersahen beide Testbenches den Fehler, ging der Mutant nicht in die Auswertung ein. Der Code ist auf GitHub.
