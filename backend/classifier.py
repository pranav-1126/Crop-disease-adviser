"""Disease detection: one model per crop. Same preprocessing as the original Flask app
(resize 224x224, pixels / 255). Independent of the chatbot."""
import logging
from pathlib import Path

import numpy as np
import tensorflow as tf
from fastapi import APIRouter, File, HTTPException, UploadFile
from PIL import Image

log = logging.getLogger("uvicorn.error")
MODEL_DIR = Path(__file__).parent / "models"
IMG_SIZE = (224, 224)

CROP_CONFIG = {
    "tomato": {"file": "tomato_model.h5", "classes": [
        "Tomato___Bacterial_spot", "Tomato___Early_blight", "Tomato___Late_blight", "Tomato___Leaf_Mold",
        "Tomato___Septoria_leaf_spot", "Tomato___Spider_mites Two-spotted_spider_mite", "Tomato___Target_Spot",
        "Tomato___Tomato_Yellow_Leaf_Curl_Virus", "Tomato___Tomato_mosaic_virus", "Tomato___healthy"]},
    "potato": {"file": "potato_model.h5", "classes": [
        "Potato___Early_blight", "Potato___Late_blight", "Potato___healthy"]},
    "corn": {"file": "corn_model.h5", "classes": [
        "Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot", "Corn_(maize)___Common_rust_",
        "Corn_(maize)___Northern_Leaf_Blight", "Corn_(maize)___healthy"]},
}

# Load once at startup. A missing model must not stop the chatbot from working.
models = {}
for crop, cfg in CROP_CONFIG.items():
    try:
        models[crop] = tf.keras.models.load_model(str(MODEL_DIR / cfg["file"]), compile=False)
    except Exception as e:
        log.warning("Could not load %s model (%s): %s", crop, cfg["file"], e)
print(f"[classifier] models loaded: {list(models)}")

router = APIRouter(prefix="/api")


@router.get("/crops")
def crops():
    return {"crops": list(CROP_CONFIG), "loaded": list(models)}


@router.post("/predict/{crop}")
def predict(crop: str, image: UploadFile = File(...)):
    crop = crop.lower()
    if crop not in CROP_CONFIG:
        raise HTTPException(400, f"Unknown crop. Choose one of: {', '.join(CROP_CONFIG)}.")
    if crop not in models:
        raise HTTPException(503, f"The {crop} model is not available on the server.")
    if not (image.content_type or "").startswith("image/"):
        raise HTTPException(400, "Please upload an image file.")
    try:
        img = Image.open(image.file).convert("RGB").resize(IMG_SIZE)
    except Exception:
        raise HTTPException(400, "Could not read that image.")
    try:
        x = np.expand_dims(np.asarray(img, dtype=np.float32) / 255.0, 0)
        probs = models[crop].predict(x, verbose=0)[0]
        names = CROP_CONFIG[crop]["classes"]
        top3 = [{"class": names[i], "confidence": round(float(probs[i]) * 100, 2)}
                for i in probs.argsort()[::-1][:3]]
    except Exception:
        log.exception("prediction failed")
        raise HTTPException(500, "Prediction failed. Please try another image.")
    return {"crop": crop, "predicted_class": top3[0]["class"],
            "confidence": top3[0]["confidence"], "top_3": top3}  # confidence is a percentage
