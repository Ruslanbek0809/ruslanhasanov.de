---
order: 2
kind: Research project · TU Ilmenau
title: Zero-shot forecasting with LLMs
tagline: "Can a language model forecast the next 24 hours more accurately than repeating the last reading?"
description: "Research project case study: a FastAPI microservice that forecasts IoT sensor data with LLMs, evaluated with 4 LLMs in 192 experiments."
period: 10/2025 – 03/2026
context: TU Ilmenau, SensBee smart-city platform. Grade 1.3.
badge: Grade 1.3
summary: "I tested four language models on temperature readings and visitor counts. In 12 of 96 temperature tests the error was lower than when I repeated the last reading. At the ice rink only one of 96 tests showed a clear improvement."
tags: [Python, FastAPI, LLMs]
flow: [Fetch, Resample, Normalize, Serialize, LLM, Filter / aggregate]
highlight: "This negative result led to my thesis topic: models that are built only for time series."
stack: [Python, FastAPI, LLMs, IoT sensor data]
links:
  - { label: sensbee_nvp on GitHub, href: "https://github.com/Ruslanbek0809/sensbee_nvp" }
---

## Problem

At the ice rink in Ilmenau I could use the last visitor count as my forecast for each quarter of an hour of the following day. How often would a general-purpose language model give a smaller error than this?

I made the same comparison for the air temperature in Manebach. Both the turnstile at the rink and the weather station in Manebach supply readings to the smart-city platform SensBee.

## Approach

For a forecast of the next 24 hours I needed 96 values, one every 15 minutes. I wrote a FastAPI service to fetch the readings, put them on a 15-minute grid and normalize them. I passed the numbers to the model as comma-separated text for it to continue. I used the models without training them on either sensor (zero-shot forecasting). After filtering the replies the service takes the median for each quarter-hour.

For each sensor I tried eight settings with one day of readings, the same eight with seven days and again with 14 days. This gave 24 tests per model. With Llama-3.3-70B via the Groq API, GPT-3.5-turbo-instruct, Llama-2-7B and Mistral-7B there were 96 tests per sensor, or 192 in all.

## Results

In 12 of the 96 temperature tests the mean absolute error was below the 1.115 °C I obtained by repeating the last reading. The lowest error was 0.81 °C for Llama-2-7B with seven days of readings and ten forecasts per call. With 14 days and the default settings the error for the same model was 12.2 °C. I cannot attribute the difference to the length of the history alone.

At the rink, repeating the last count gave a mean absolute error of 18.698 visitors. In one of the 96 tests the error was clearly lower, at 7.05 visitors for Llama-3.3-70B with 14 days of readings. Three other tests improved on the reference only marginally.

I could not rely on these models to improve on the last reading. In my thesis I now test models pretrained specifically for time series. The project was graded 1.3.
