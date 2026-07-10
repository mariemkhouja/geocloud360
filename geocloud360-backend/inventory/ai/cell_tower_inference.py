import os
from collections import Counter
from ultralytics import YOLO


print("### AI FILE LOADED ###")
# Chemin absolu du fichier actuel (ai/)
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Chemin vers le modèle
MODEL_PATH = os.path.join(BASE_DIR, "models", "best.pt")

# Charger le modèle
model = YOLO(MODEL_PATH)
def analyze_cell_tower_image(image_path, conf=0.25):
    print("### analyze_cell_tower_image CALLED ###")
    print("IMAGE PATH:", image_path)
    results = model.predict(source=image_path, save=False, conf=conf)

    boxes = results[0].boxes
    names = results[0].names

    print("MODEL NAMES:", names)

    detected_classes = []

    # 🔍 DEBUG + FILTRAGE
    for i in range(len(boxes)):
        cls_id = int(boxes.cls[i])
        confidence = float(boxes.conf[i])
        label = names[cls_id]

        print("Detected:", label, "confidence:", confidence)

        # 🔥 IMPORTANT : filtrer les faux positifs
        if confidence >= 0.25:
            detected_classes.append(label)

    counts = Counter(detected_classes)

    output = {
        "image": os.path.basename(image_path),
        "presence_antenne": counts.get("antenna", 0) > 0,
        "nombre_antennes": counts.get("antenna", 0),
        "presence_parabole": counts.get("mw_dish", 0) > 0,
        "nombre_paraboles": counts.get("mw_dish", 0),
        "presence_rru": counts.get("rru", 0) > 0,
        "nombre_rru": counts.get("rru", 0),
        "ai_commentaire": (
        f"IA : {counts.get('antenna', 0)} antenne(s), "
        f"{counts.get('mw_dish', 0)} parabole(s), "
        f"{counts.get('rru', 0)} RRU détecté(s).")
    }

    return output