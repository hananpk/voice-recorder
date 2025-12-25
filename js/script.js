import { formatTime } from './utils.js';
import { drawWaveform } from './visualizer.js';
import { saveRecording } from './storage.js';
import { loadRecordings } from './ui.js';

let mediaRecorder;
let audioChunks = [];
let isRecording = false;
let stopVisualizer;
let startTime;
let timerInterval;
let stream;

const recordButton = document.getElementById("record-button");
const timerDisplay = document.querySelector(".timer");
const canvas = document.getElementById("waveform");
const ctx = canvas.getContext("2d");
const recordingsList = document.getElementById("recordings-list");
const input = document.getElementById("recordingName");
const label = document.getElementById("search-label");
const expandBtn = document.querySelector(".expand");
const recordControls = document.getElementById("record-controls");
const askAi = document.getElementById("ask-ai");

const refreshUI = () => loadRecordings(recordingsList, input.value, refreshUI);

askAi.addEventListener("click", () => alert("AI is Coming.... Stay tuned for update! 🙈"));

expandBtn.addEventListener("click", () => recordControls.classList.toggle("expanded"));

input.addEventListener("input", () => {
  label.style.display = input.value.trim() !== "" ? "none" : "inline";
  refreshUI();
});

recordButton.onclick = async () => {
  if (!isRecording) {
    if (!navigator.mediaDevices?.getUserMedia) {
      alert("Your browser does not support audio recording.");
      return;
    }

    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Microphone access error: " + err.name);
      return;
    }

    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const source = audioContext.createMediaStreamSource(stream);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 2048;
    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    source.connect(analyser);
    
    stopVisualizer = drawWaveform(canvas, ctx, analyser, dataArray);

    let mimeType = ["audio/mp4", "audio/aac", "audio/webm; codecs=opus", "audio/webm"]
                    .find(type => MediaRecorder.isTypeSupported(type)) || "";

    mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
    startTime = Date.now();

    timerDisplay.innerHTML = '<i class="fa-solid fa-pause"></i> 00:00';
    timerInterval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      timerDisplay.innerHTML = `<i class="fa-solid fa-pause"></i> ${formatTime(elapsed)}`;
    }, 1000);

    audioChunks = [];
    mediaRecorder.ondataavailable = (e) => audioChunks.push(e.data);
    mediaRecorder.onstop = async () => {
      const durationInSeconds = Math.round((Date.now() - startTime) / 1000);
      const blob = new Blob(audioChunks, { type: mediaRecorder.mimeType || "audio/mp4" });
      const reader = new FileReader();
      
      reader.onloadend = () => {
        const fileName = prompt("Enter a name for recording:") || `Recording-${Date.now()}`;
        saveRecording({
          name: fileName,
          duration: durationInSeconds,
          dataUrl: reader.result,
          mimeType: blob.type,
          timestamp: new Date().toISOString(),
        });
        refreshUI();
      };
      reader.readAsDataURL(blob);
    };

    mediaRecorder.start();
    recordButton.textContent = "Done";
    isRecording = true;
  } else {
    mediaRecorder.stop();
    if (stopVisualizer) stopVisualizer();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    clearInterval(timerInterval);
    isRecording = false;
    recordButton.textContent = "Start";
    timerDisplay.innerHTML = '<i class="fa-solid fa-play"></i> 00:00';
    stream.getTracks().forEach((track) => track.stop());
  }
};


refreshUI();
