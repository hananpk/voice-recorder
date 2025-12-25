export const getRecordings = () => {
  return JSON.parse(localStorage.getItem("recordings") || "[]");
};

export const saveRecording = (newRecording) => {
  const recordings = getRecordings();
  recordings.push(newRecording);
  localStorage.setItem("recordings", JSON.stringify(recordings));
};

export const deleteRecording = (recToDelete) => {
  const recordings = getRecordings();
  const index = recordings.findIndex(
    (r) => r.name === recToDelete.name && r.dataUrl === recToDelete.dataUrl
  );
  if (index > -1) {
    recordings.splice(index, 1);
    localStorage.setItem("recordings", JSON.stringify(recordings));
    return true;
  }
  return false;
};