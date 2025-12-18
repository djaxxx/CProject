import json
import os
import time
import requests
from duckduckgo_search import DDGS

# --- CONFIGURATION ---
INPUT_FOLDER = 'open-db/GPU'             # Le nom exact de ton dossier contenant les JSON
OUTPUT_FOLDER = 'images_GPU'     # Le dossier où les images seront stockées

# Création du dossier de sortie
if not os.path.exists(OUTPUT_FOLDER):
    os.makedirs(OUTPUT_FOLDER)

def download_image(url, filename):
    """Télécharge l'image depuis l'URL."""
    try:
        headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
        response = requests.get(url, headers=headers, timeout=10)
        if response.status_code == 200:
            with open(filename, 'wb') as f:
                f.write(response.content)
            return True
    except Exception as e:
        print(f"  ❌ Erreur technique : {e}")
    return False

def get_best_query(data):
    """Détermine la recherche la plus précise possible selon les données dispos."""
    gen_info = data.get('general_product_information', {})
    meta = data.get('metadata', {})
    
    # 1. Priorité : Amazon SKU (Le plus standard pour les images)
    if gen_info.get('amazon_sku'):
        return gen_info['amazon_sku'], "Amazon SKU"
        
    # 2. Priorité : Newegg SKU (Très bon pour le hardware US/Global)
    if gen_info.get('newegg_sku'):
        return gen_info['newegg_sku'], "Newegg SKU"

    # 3. Priorité : Part Number (Référence constructeur exacte)
    # Exemple : "AMD 100-300000078"
    part_nums = meta.get('part_numbers')
    if part_nums and isinstance(part_nums, list) and len(part_nums) > 0:
        return f"{meta.get('manufacturer')} {part_nums[0]}", "Part Number"

    # 4. Dernier recours : Nom complet
    return f"{meta.get('manufacturer')} {meta.get('name')}", "Nom Complet"

def main():
    print(f"📂 Lecture du dossier '{INPUT_FOLDER}'...")
    
    # On liste tous les fichiers .json du dossier
    try:
        files = [f for f in os.listdir(INPUT_FOLDER) if f.endswith('.json')]
    except FileNotFoundError:
        print(f"❌ ERREUR: Le dossier '{INPUT_FOLDER}' est introuvable au même endroit que ce script.")
        return

    print(f"🚀 {len(files)} fichiers trouvés. Démarrage...")
    
    ddgs = DDGS()
    count_success = 0

    for filename in files:
        filepath = os.path.join(INPUT_FOLDER, filename)
        
        try:
            with open(filepath, 'r', encoding='utf-8') as f:
                data = json.load(f)
        except Exception as e:
            print(f"⚠️ Impossible de lire {filename}: {e}")
            continue

        # ID unique pour le nom du fichier image
        p_id = data.get('opendb_id')
        if not p_id: 
            continue

        target_file = os.path.join(OUTPUT_FOLDER, f"{p_id}.jpg")

        # Skip si déjà fait
        if os.path.exists(target_file):
            # print(f"⏩ {filename} déjà traité.") # Décommente pour voir les skips
            continue

        # Déterminer quoi chercher
        query, method = get_best_query(data)
        
        print(f"🔍 Traitement : {data.get('metadata', {}).get('name', 'Inconnu')}")
        print(f"   ↳ Recherche par {method}: '{query}'")

        try:
            # Recherche DuckDuckGo
            results = ddgs.images(
                keywords=query,
                region="wt-wt",
                safesearch="off",
                max_results=1
            )

            if results:
                image_url = results[0]['image']
                if download_image(image_url, target_file):
                    print(f"   ✅ Image sauvegardée ({p_id}.jpg)")
                    count_success += 1
                else:
                    print("   ⚠️ Échec téléchargement.")
            else:
                print("   ⚠️ Aucune image trouvée.")

        except Exception as e:
            print(f"   ❌ Erreur API : {e}")

        # Pause anti-ban (important !)
        time.sleep(1.5)

    print(f"\n🎉 Terminé ! {count_success} nouvelles images téléchargées dans '{OUTPUT_FOLDER}'.")

if __name__ == "__main__":
    main()