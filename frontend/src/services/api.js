import axios from "axios";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
const http = axios.create({ baseURL: API, timeout: 60000 });

export async function sendChat(message, detectedDisease = null) {
  try {
    const { data } = await http.post("/api/chat", { message, detected_disease: detectedDisease });
    return data; // { answer, sources: [{source, score}], used_rag }
  } catch (e) {
    const detail = e.response?.data?.detail;
    if (typeof detail === "string") throw new Error(detail);
    throw new Error("Cannot reach the server. Please check that the backend is running.");
  }
}

// ---- Disease detection: one model per crop (tomato | potato | corn) ----
export async function predictDisease(image, crop) {
  const form = new FormData();
  form.append("image", image);
  try {
    const { data } = await http.post(`/api/predict/${crop}`, form);
    return data; // { crop, predicted_class, confidence (percent), top_3: [{class, confidence}] }
  } catch (e) {
    const detail = e.response?.data?.detail;
    throw new Error(typeof detail === "string" ? detail : "Could not get a prediction. Is the backend running?");
  }
}
