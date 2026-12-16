# PLC Lab — Control Simulator

A static, browser-based PLC training simulator inspired by common Beckhoff/TwinCAT workflows. It runs locally in the browser and does not connect to a real PLC or control hardware.

## Features

- Start/stop a simulated PLC runtime with a 100 ms scan cycle.
- Explore a live ladder view of a motor seal-in circuit with an emergency-stop interlock.
- Toggle the safety circuit and momentarily operate start/stop inputs.
- Simulate a photoeye and count parts while the conveyor output is energized.
- Inspect digital input/output status and a timestamped event log.
- Deploy as a static site to GitHub Pages without a build step or dependencies.

## Run locally

Open `index.html` in a browser, or serve this directory with any static file server.

## Deploy to GitHub Pages

1. Push this project to the `main` branch of a GitHub repository.
2. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**.
3. The included workflow deploys the site on each push to `main`. The published URL appears in the workflow run or the Pages settings.

The simulator is for training and demonstration only. It is not a safety system and must not be used for industrial control.
