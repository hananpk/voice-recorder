import { formatTime, formatDate, downloadAudio } from './utils.js';
import { getRecordings, deleteRecording } from './storage.js';

export const loadRecordings = (recordingsList, searchTerm = "", onUpdate) => {
  recordingsList.innerHTML = "";
  const recordings = getRecordings()
    .reverse()
    .filter((rec) => rec.name.toLowerCase().includes(searchTerm.toLowerCase()));

  if (recordings.length === 0) {
    const noResult = document.createElement("div");
    noResult.className = "no-results";
    noResult.innerHTML = '<i class="fa-solid fa-microphone"></i> No recordings found.';
    recordingsList.appendChild(noResult);
    return;
  }

  recordings.forEach((rec) => {
    const container = document.createElement("div");
    container.className = "recording-item";

    const meta = document.createElement("div");
    meta.className = "recording-meta";
    meta.textContent = formatDate(rec.timestamp || new Date());

    const title = document.createElement("p");
    title.className = "recording-title";
    title.innerHTML = `${rec.name} <span class="recording-duration">(${formatTime(rec.duration)})</span>`;

    const howler = new Howl({
      src: [rec.dataUrl],
      format: ["mp3", "aac", "webm"],
      html5: true,
      preload: true,
    });

    let isPlaying = false;
    const player = document.createElement("div");
    player.className = "custom-player";
    const playerWrapper = document.createElement("div");
    playerWrapper.className = "custom-player-wrapper";

    const playBtn = document.createElement("button");
    playBtn.className = "icon-button play-button";
    playBtn.innerHTML = '<i class="fa-solid fa-play"></i>';

    const progress = document.createElement("input");
    progress.type = "range";
    progress.className = "progress-bar progress-slider";
    progress.style.cssText = "width: 100%; margin: 10px 0; height: 5px; border-radius: 5px; background: #848488; outline: none; cursor: pointer; accent-color: #000;";

    const timeDisplay = document.createElement("span");
    timeDisplay.className = "time-display";
    
    const updateTimeDisplay = () => {
        timeDisplay.textContent = `00:00 / ${formatTime(rec.duration)}`;
    };

    howler.on("load", updateTimeDisplay);
    if (howler.state() === "loaded") updateTimeDisplay();

    let progressInterval;
    playBtn.onclick = () => {
      if (isPlaying) {
        howler.pause();
        playBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
        clearInterval(progressInterval);
      } else {
        howler.play();
        playBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
        progressInterval = setInterval(() => {
          const seekTime = howler.seek();
          const duration = howler.duration();
          progress.value = isNaN(duration) || duration === 0 ? 0 : (seekTime / duration) * 100;
          timeDisplay.textContent = `${formatTime(Math.floor(seekTime))} / ${formatTime(rec.duration)}`;
        }, 200);
      }
      isPlaying = !isPlaying;
    };

    progress.addEventListener("input", () => {
      const duration = howler.duration();
      if (isNaN(duration) || !isFinite(duration) || duration === 0) return;
      const seekTime = (progress.value / 100) * duration;
      howler.seek(seekTime);
    });

    howler.on("end", () => {
      playBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
      isPlaying = false;
      clearInterval(progressInterval);
      progress.value = 0;
      updateTimeDisplay();
    });

    playerWrapper.appendChild(playBtn);
    playerWrapper.appendChild(progress);
    player.appendChild(playerWrapper);
    player.appendChild(timeDisplay);

    const docBtn = createActionButton("./assets/images/doc.svg", "Document Icon", () => alert("Transcript is coming soon! 🙈"));
    const writeBtn = createActionButton("./assets/images/write.svg", "Write Icon", () => alert("Editing is coming soon! 🙈"));

    const topSection = document.createElement("div");
    topSection.className = "recording-top";
    topSection.append(meta, title);

    const dropdown = document.createElement("div");
    dropdown.className = "dropdown-menu";

    const downloadBtn = createDropdownItem("fa-download", "Download", () => {
      const arr = rec.dataUrl.split(",");
      const mime = rec.mimeType || "audio/mp4";
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) u8arr[n] = bstr.charCodeAt(n);
      downloadAudio(new Blob([u8arr], { type: mime }), `${rec.name}.mp3`);
    });

    const deleteBtn = createDropdownItem("fa-trash", "Delete", () => {
      if (deleteRecording(rec)) {
        howler.unload();
        onUpdate();
      }
    }, "#e74c3c");

    dropdown.append(downloadBtn, deleteBtn);

    const actions = document.createElement("div");
    actions.className = "recording-actions";
    
    const speedBtn = document.createElement("button");
    speedBtn.className = "action-button speed-toggle";
    speedBtn.textContent = "1x";
    let localSpeed = 1;
    speedBtn.onclick = () => {
      localSpeed = localSpeed === 1 ? 2 : 1;
      howler.rate(localSpeed);
      speedBtn.textContent = `${localSpeed}x`;
    };

    const moreBtn = document.createElement("button");
    moreBtn.className = "action-button more-button";
    moreBtn.innerHTML = `<img src="./assets/images/menu.svg" alt="More">`;
    moreBtn.onclick = (e) => { e.stopPropagation(); dropdown.classList.toggle("open"); };

    document.addEventListener('click', () => dropdown.classList.remove('open'));

    actions.append(docBtn, writeBtn, speedBtn, moreBtn, dropdown);
    const controls = document.createElement("div");
    controls.className = "recording-controls";
    controls.append(player, actions);

    container.append(topSection, controls);
    recordingsList.appendChild(container);
  });
};


function createActionButton(src, alt, onclick) {
  const btn = document.createElement("button");
  btn.className = "action-button";
  btn.innerHTML = `<img src="${src}" alt="${alt}">`;
  btn.onclick = onclick;
  return btn;
}

function createDropdownItem(icon, text, onclick, color) {
  const btn = document.createElement("button");
  btn.className = "dropdown-item";
  btn.innerHTML = `<i class="fa-solid ${icon}" style="margin-right: 8px;"></i> ${text}`;
  if (color) btn.style.color = color;
  btn.onclick = onclick;
  return btn;
}