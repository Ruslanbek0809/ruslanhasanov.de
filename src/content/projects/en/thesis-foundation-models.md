---
order: 1
wide: true
kind: "Master's thesis · TU Ilmenau"
title: Evaluating Pretrained Time Series Foundation Models for Smart City Sensor Forecasting
tagline: Do pretrained forecasting models beat trained baselines on messy city sensor data?
description: "Master's thesis case study: six pretrained time-series foundation models against trained baselines on real smart-city sensor data, zero-shot and fine-tuned."
period: 09/2026 – 03/2027
context: TU Ilmenau, Databases and Information Systems Group. Individual thesis. No grade yet.
badge: In progress
summary: "I compare six pretrained time-series models with trained baselines on real sensor data. In a preliminary pilot, Chronos-2 cut the 24-hour error by about 29 % against the seasonal-naive reference. The numbers can change."
tags: [Python, PyTorch, Chronos-2, FastAPI, Docker, HPC]
figures:
  - { label: Pretrained models, value: "6" }
  - { label: Rolling forecasts, value: "1,000+ / model" }
  - { label: Compute, value: "4× A100" }
  - { label: Serving latency, value: "0.5–1.7 s" }
chart:
  title: 24-hour error against seasonal-naive
  bars:
    - { label: Seasonal-naive reference, percent: 100, value: "100 %" }
    - { label: Best trained baseline, percent: 82, value: "−18 %" }
    - { label: Chronos-2, percent: 71, value: "−29 %", accent: true }
  note: Shorter is better. Preliminary pilot, the numbers can change.
highlight: "In the preliminary pilot, 70–74 % of the readings fell within the 80 % intervals. After recalibration the share was 80 %. These figures can change."
stack: [Python, PyTorch, Chronos-2, TimesFM-2.5, Moirai-2, DeepAR, PatchTST, FastAPI, Docker, Linux, HPC, SSH]
links: []
---

## Problem

A city sensor may have a short measurement history. Even for a sensor that has been in use for a long time, an outage can leave a gap in the readings.

A time series foundation model has already been trained on many datasets. In my master’s thesis I compare the forecasts it makes without any further training (zero-shot) with those of models I train on the city’s sensor data.

## Approach

I run the comparison twice for each of the six pretrained models, including Chronos-2 and TimesFM-2.5. In the second run I first train the model further on the sensor data. This allows me to compare its forecasts before and after fine-tuning. The models trained for comparison include statistical, boosting and deep learning models.

Each time I move the starting point of the forecast forward, a different part of the sensor record enters the evaluation. I make more than 1,000 such rolling forecasts per model and test the effect of gaps and outages. The runs use four NVIDIA A100 GPUs.

I use quantile loss to score the predicted quantiles. For the comparison of forecast accuracy I use Diebold-Mariano tests with the Holm correction for multiple comparisons. I fixed the protocol before the confirmatory test.

## Results

The following results are from a preliminary pilot. My thesis is still in progress and the numbers can change.

In 30 out of 30 tests the six pretrained models did better than a forecast that simply repeated the last seasonal cycle. The 24-hour forecast error for Chronos-2 was 29 % below that of this seasonal-naive reference. For the best trained baseline it was 18 % below the same reference.

How often did the reading fall within the forecast interval? For an 80 % interval I would expect this to be the case for about 80 out of every 100 readings. In the pilot only 70–74 % fell within the interval. After recalibration the share was 80 %.

A FastAPI service returns a forecast with its 80 % interval in 0.5–1.7 seconds.
