import json
import os
import time
import requests
from duckduckgo_search import DDGS

# --- CONFIGURATION ---
BASE_INPUT_FOLDER = 'open-db'     # Dossier racine contenant les catégories (CPU, GPU, etc.)
OUTPUT_PREFIX = 'images_'         # Préfixe des dossiers de sortie (ex: images_GPU, images_CPU)

# Liste des catégories à ignorer ou à traiter spécifiquement si besoin
# Laisser vide pour tout traiter.
SKIP_CATEGORIES = [] 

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
    part_nums = meta.get('part_numbers')
    if part_nums and isinstance(part_nums, list) and len(part_nums) > 0:
        return f"{meta.get('manufacturer')} {part_nums[0]}", "Part Number"

    # 4. Dernier recours : Nom complet
    return f"{meta.get('manufacturer')} {meta.get('name')}", "Nom Complet"

def process_category(category):
    input_folder = os.path.join(BASE_INPUT_FOLDER, category)
    output_folder = f"{OUTPUT_PREFIX}{category}"

    if not os.path.exists(input_folder):
        print(f"⚠️ Catégorie '{category}' introuvable dans {BASE_INPUT_FOLDER}. Skip.")
        return

    # Création du dossier de sortie
    if not os.path.exists(output_folder):
        os.makedirs(output_folder)
        print(f"📁 Création du dossier : {output_folder}")

    print(f"\n📂 Traitement de la catégorie : {category}")
    print(f"   Source : {input_folder}")
    print(f"   Destination : {output_folder}")

    # On liste tous les fichiers .json du dossier
    try:
        files = [f for f in os.listdir(input_folder) if f.endswith('.json')]
    except Exception as e:
        print(f"❌ Erreur lecture dossier {category}: {e}")
        return

    print(f"🚀 {len(files)} produits trouvés. Démarrage...")
    
    ddgs = DDGS()
    count_success = 0

    for filename in files:
        filepath = os.path.join(input_folder, filename)
        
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

        target_file = os.path.join(output_folder, f"{p_id}.jpg")

        # Skip si déjà fait
        if os.path.exists(target_file):
            # print(f"⏩ {filename} déjà traité.") 
            continue

        # Déterminer quoi chercher
        query, method = get_best_query(data)
        
        print(f"[{category}] 🔍 {data.get('metadata', {}).get('name', 'Inconnu')[:30]}...")
        # print(f"   ↳ Recherche : {query}")


        try:
            # 3 Retries for robustness
            for attempt in range(3):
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
                            print(f"   ✅ Image ok")
                            count_success += 1
                            break # Success, exit retry loop
                        else:
                            print(f"   ⚠️ Échec DL (Tentative {attempt+1}/3)")
                    else:
                        print("   ⚠️ Pas d'image trouvée")
                        break # No need to retry if no results found
                except Exception as e:
                    print(f"   ❌ Erreur API (Tentative {attempt+1}/3): {e}")
                    time.sleep(2) # Wait a bit more on error
            
        except Exception as e:
             # Global error for this item
             print(f"   ❌ Erreur Fatale: {e}")

        # Pause anti-ban (important !)
        time.sleep(1.5)

    print(f"🎉 Terminé pour {category} ! {count_success} images téléchargées.")

def main():
    if not os.path.exists(BASE_INPUT_FOLDER):
        print(f"❌ Erreur: Dossier '{BASE_INPUT_FOLDER}' introuvable.")
        return

    # Lister les dossiers dans open-db
    all_items = os.listdir(BASE_INPUT_FOLDER)
    categories = [d for d in all_items if os.path.isdir(os.path.join(BASE_INPUT_FOLDER, d))]
    
    print(f"📋 Catégories détectées : {', '.join(categories)}")
    
    for cat in categories:
        if cat in SKIP_CATEGORIES:
            print(f"⏩ Skip catégorie {cat} (config)")
            continue
        
        process_category(cat)
        print("-" * 40)

    print("\n🏁 Tout le traitement est terminé.")

if __name__ == "__main__":
    main()
