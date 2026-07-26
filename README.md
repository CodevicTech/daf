# StammerCure

A professional Delayed Auditory Feedback (DAF) application for speech pacing and stammering/stuttering therapy, designed and developed by **codevictech.in**.

## Features

- **Dynamic Auditory Delay (0ms – 500ms)**: Bypasses processing delay completely when set to `0ms` (perfect parallel, instant voice loop) and scales dynamically.
- **Microphone Input Boost & Gain Controls**: Calibrate microphone sensitivity and feedback output levels.
- **Vocal Equalizer Filters**: Built-in High-Pass and Low-Pass acoustic filters to reduce environment rumble and whistle.
- **Headphone Detector Badge**: Prompts the user to plug in headphones and turns green/says "Connected" when active, safeguarding against acoustic loops.
- **Voice Practice Monitor**: Record, save, and download practice sessions to analyze fluency improvement.
- **Metronome & Practice Passages**: Integrated speech therapy pacing tools to help synchronize breathing and vocal onset.
- **Always-On Background Mode**: Incorporates screen wake locks to keep speech coaching processing active during daily tasks.

## Android App Setup

The application is fully integrated with **Capacitor** to build native Android APKs.

### Prerequisites

- NodeJS >= 22.0.0
- JDK 21

### Building the Project

To build the web client and sync the assets to the Android platform:

```bash
# Install package dependencies
npm install

# Compile the web application assets
npm run build

# Sync the distribution output to Capacitor Android project
npx cap sync android
```
Email partner [codermails](https://codermails.com)
technology parter [PowerMTA](https://buypowermta.shop)
---
Developed with ❤️ by [codevictech.in](https://codevictech.in)
