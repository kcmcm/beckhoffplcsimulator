const state = {
  running: false,
  estopHealthy: true,
  startPressed: false,
  stopPressed: false,
  motorLatched: false,
  sensorDetected: false,
  parts: 0,
  scans: 0,
  events: 1,
  pulseTimeouts: new Set(),
  toastTimeout: null,
};

const $ = (id) => document.getElementById(id);
const elements = {
  runButton: $("runButton"),
  stopButton: $("stopButton"),
  resetButton: $("resetButton"),
  controllerState: $("controllerState"),
  controller: document.querySelector(".controller-state"),
  stateLight: $("stateLight"),
  runIndicator: $("runIndicator"),
  runMetric: $("runMetric"),
  scanTime: $("scanTime"),
  scanMetric: $("scanMetric"),
  partsCount: $("partsCount"),
  motorIndicator: $("motorIndicator"),
  motorMetric: $("motorMetric"),
  estopToggle: $("estopToggle"),
  estopLed: $("estopLed"),
  startToggle: $("startToggle"),
  stopToggle: $("stopToggle"),
  startLed: $("startLed"),
  stopLed: $("stopLed"),
  motorLed: $("motorLed"),
  alarmLed: $("alarmLed"),
  motorOutput: $("motorOutput"),
  alarmOutput: $("alarmOutput"),
  networkState: $("networkState"),
  estopContact: $("estopContact"),
  startContact: $("startContact"),
  holdContact: $("holdContact"),
  stopContact: $("stopContact"),
  motorCoil: $("motorCoil"),
  sensorButton: $("sensorButton"),
  sensorStatus: $("sensorStatus"),
  sensorVisual: $("sensorVisual"),
  eventLog: $("eventLog"),
  eventCount: $("eventCount"),
  toast: $("toast"),
};

function timestamp() {
  return new Date().toLocaleTimeString("en-GB", { hour12: false });
}

function addEvent(message, type = "info") {
  const entry = document.createElement("div");
  entry.className = "event-entry";
  const time = document.createElement("time");
  time.textContent = timestamp();
  const dot = document.createElement("span");
  dot.className = `event-dot ${type}`;
  const text = document.createElement("span");
  text.textContent = message;
  entry.append(time, dot, text);
  elements.eventLog.prepend(entry);
  state.events += 1;
  while (elements.eventLog.children.length > 50) elements.eventLog.lastElementChild.remove();
  elements.eventCount.textContent = `${state.events} ${state.events === 1 ? "event" : "events"}`;
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("visible");
  clearTimeout(state.toastTimeout);
  state.toastTimeout = setTimeout(() => elements.toast.classList.remove("visible"), 2400);
}

function updateView(scanDuration) {
  const motorOn = state.running && state.estopHealthy && state.motorLatched && !state.stopPressed;
  const alarmOn = state.running && !state.estopHealthy;
  const active = state.running && state.estopHealthy && (state.startPressed || state.motorLatched) && !state.stopPressed;

  elements.controllerState.textContent = state.running ? (state.estopHealthy ? "RUNNING" : "RUNNING · SAFETY") : "STOPPED";
  elements.controller.classList.toggle("running", state.running && state.estopHealthy);
  elements.controller.classList.toggle("fault", state.running && !state.estopHealthy);
  elements.runMetric.textContent = state.running ? "RUNNING" : "STOPPED";
  elements.runIndicator.classList.toggle("on", state.running && state.estopHealthy);
  elements.runIndicator.classList.toggle("alarm", state.running && !state.estopHealthy);
  elements.runButton.disabled = state.running;
  elements.stopButton.disabled = !state.running;
  elements.scanTime.textContent = state.running ? `${scanDuration.toFixed(2)} ms` : "—";
  elements.scanMetric.textContent = state.running ? scanDuration.toFixed(2) : "—";
  elements.partsCount.textContent = String(state.parts).padStart(4, "0");
  elements.motorMetric.textContent = motorOn ? "ON" : "OFF";
  elements.motorIndicator.classList.toggle("on", motorOn);
  elements.estopLed.classList.toggle("on", state.estopHealthy);
  elements.startLed.classList.toggle("on", state.startPressed);
  elements.stopLed.classList.toggle("on", state.stopPressed);
  elements.motorLed.classList.toggle("on", motorOn);
  elements.alarmLed.classList.toggle("alarm", alarmOn);
  elements.motorOutput.textContent = motorOn ? "ON" : "OFF";
  elements.motorOutput.classList.toggle("on", motorOn);
  elements.alarmOutput.textContent = alarmOn ? "ON" : "OFF";
  elements.alarmOutput.classList.toggle("on", alarmOn);
  elements.networkState.textContent = active ? "ENERGIZED" : "IDLE";
  elements.networkState.classList.toggle("active", active);
  elements.estopContact.classList.toggle("energized", state.running && state.estopHealthy);
  elements.startContact.classList.toggle("energized", state.running && state.startPressed);
  elements.holdContact.classList.toggle("energized", state.running && state.motorLatched);
  elements.stopContact.classList.toggle("energized", state.running && !state.stopPressed);
  elements.motorCoil.classList.toggle("energized", motorOn);

  const wires = document.querySelectorAll(".branch > .wire");
  wires[0].classList.toggle("live", state.running && state.estopHealthy);
  wires[1].classList.toggle("live", state.running && state.estopHealthy && (state.startPressed || state.motorLatched));
  wires[2].classList.toggle("live", active);
  wires[3].classList.toggle("live", active);
  document.querySelector(".parallel").classList.toggle("active", state.running && state.estopHealthy);
  document.querySelectorAll(".parallel-branch").forEach((branch, index) => {
    branch.classList.toggle("active", state.running && state.estopHealthy && (index === 0 ? state.startPressed : state.motorLatched));
  });

  elements.sensorVisual.classList.toggle("detected", state.sensorDetected);
  elements.sensorVisual.classList.toggle("running", motorOn);
  elements.sensorStatus.classList.toggle("detected", state.sensorDetected);
  elements.sensorStatus.innerHTML = `<i></i> ${state.sensorDetected ? "DETECTED" : "CLEAR"}`;
}

function scan() {
  const startedAt = performance.now();
  if (state.running) {
    const canRun = state.estopHealthy && !state.stopPressed;
    state.motorLatched = canRun && (state.startPressed || state.motorLatched);
    state.scans += 1;
  } else {
    state.motorLatched = false;
  }
  updateView(performance.now() - startedAt);
}

function pressMomentarily(key, button, led) {
  if (!state.running) {
    showToast("Start the PLC runtime before operating inputs.");
    addEvent("Input ignored while PLC is stopped.", "warning");
    return;
  }
  state[key] = true;
  button.classList.add("pressed");
  led.classList.add("on");
  clearTimeout(state.pulseTimeouts[key]);
  state.pulseTimeouts[key] = setTimeout(() => {
    state[key] = false;
    button.classList.remove("pressed");
    led.classList.remove("on");
  }, 250);
}

function setEstopHealthy(healthy) {
  state.estopHealthy = healthy;
  elements.estopToggle.classList.toggle("active", healthy);
  elements.estopToggle.setAttribute("aria-checked", String(healthy));
  elements.estopToggle.setAttribute("aria-label", healthy ? "Emergency stop circuit healthy" : "Emergency stop active");
  if (!healthy) {
    state.motorLatched = false;
    addEvent("Emergency stop activated. Motor output dropped.", "error");
  } else {
    addEvent("Emergency stop circuit restored.", "success");
  }
  updateView(0);
}

elements.runButton.addEventListener("click", () => {
  if (state.running) return;
  state.running = true;
  addEvent("PLC runtime started. Scan cycle active.", "success");
  scan();
});

elements.stopButton.addEventListener("click", () => {
  if (!state.running) return;
  state.running = false;
  state.motorLatched = false;
  state.startPressed = false;
  state.stopPressed = false;
  addEvent("PLC runtime stopped. Outputs de-energized.", "warning");
  updateView(0);
});

elements.resetButton.addEventListener("click", () => {
  state.parts = 0;
  state.motorLatched = false;
  state.startPressed = false;
  state.stopPressed = false;
  if (!state.estopHealthy) setEstopHealthy(true);
  addEvent("Program state and part counter reset.", "info");
  updateView(0);
  showToast("Counter and latched outputs reset.");
});

elements.estopToggle.addEventListener("click", () => setEstopHealthy(!state.estopHealthy));
elements.startToggle.addEventListener("click", () => pressMomentarily("startPressed", elements.startToggle, elements.startLed));
elements.stopToggle.addEventListener("click", () => pressMomentarily("stopPressed", elements.stopToggle, elements.stopLed));

elements.sensorButton.addEventListener("click", () => {
  if (state.sensorDetected) return;
  state.sensorDetected = true;
  if (state.running && state.motorLatched && state.estopHealthy) {
    state.parts += 1;
    addEvent(`Photoeye detected part ${String(state.parts).padStart(4, "0")}.`, "success");
  } else {
    addEvent("Photoeye triggered; conveyor is not running, part not counted.", "warning");
    showToast("Part not counted — start the conveyor first.");
  }
  updateView(0);
  setTimeout(() => {
    state.sensorDetected = false;
    updateView(0);
  }, 450);
});

$("clearLog").addEventListener("click", () => {
  elements.eventLog.replaceChildren();
  state.events = 0;
  elements.eventCount.textContent = "0 events";
});

function updateClock() {
  $("clock").textContent = timestamp();
}

updateClock();
setInterval(updateClock, 1000);
setInterval(scan, 100);
updateView(0);
