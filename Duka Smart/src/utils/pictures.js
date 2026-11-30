// Product pictures. The backend keeps them when it has an `image` column; this browser copy is the fallback
// so a picture still shows if the backend has not been updated yet.
const KEY = "duka_pics";

function all() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}

export const localPic = (id) => all()[id] || "";

export function savePic(id, url) {
  try {
    const map = all();
    if (url) map[id] = url;
    else delete map[id];
    localStorage.setItem(KEY, JSON.stringify(map));
  } catch {
    // storage full or blocked: the backend copy (if any) still works
  }
}

// shrinks a chosen photo to a small square so it saves and loads quickly
export function shrinkImage(file, size = 240) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      canvas.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That file is not a picture"));
    };
    img.src = url;
  });
}
