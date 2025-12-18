import os
from PIL import Image
from concurrent.futures import ThreadPoolExecutor

INPUT_FOLDER = 'images_GPU'
OUTPUT_FOLDER = 'public/products'  # Next.js public folder
MAX_SIZE = (800, 800)
QUALITY = 80

if not os.path.exists(OUTPUT_FOLDER):
    try:
        os.makedirs(OUTPUT_FOLDER)
        print(f"Created directory: {OUTPUT_FOLDER}")
    except OSError as e:
        print(f"Error creating directory {OUTPUT_FOLDER}: {e}")

def process_image(filename):
    if not filename.lower().endswith(('.jpg', '.jpeg', '.png')):
        return
    
    input_path = os.path.join(INPUT_FOLDER, filename)
    file_root, _ = os.path.splitext(filename)
    output_path = os.path.join(OUTPUT_FOLDER, f"{file_root}.webp")
    
    # Optional: Skip if already exists to save time on re-runs
    # if os.path.exists(output_path):
    #     return 

    try:
        with Image.open(input_path) as img:
            # Convert to RGB (in case of RGBA/P formats)
            if img.mode in ("RGBA", "P"):
                img = img.convert("RGB")
            
            img.thumbnail(MAX_SIZE, Image.Resampling.LANCZOS)
            img.save(output_path, "WEBP", quality=QUALITY)
            # print(f"✅ {filename} -> {file_root}.webp") 
    except Exception as e:
        print(f"❌ Error processing {filename}: {e}")

def main():
    if not os.path.exists(INPUT_FOLDER):
        print(f"Folder {INPUT_FOLDER} not found.")
        return

    files = [f for f in os.listdir(INPUT_FOLDER) if f.lower().endswith(('.jpg', '.jpeg', '.png'))]
    print(f"🚀 Optimizing {len(files)} images to '{OUTPUT_FOLDER}'...")
    print("   Resizing to max 800x800, converting to WebP (q=80)...")
    
    # Use ThreadPoolExecutor for speed
    with ThreadPoolExecutor(max_workers=8) as executor:
        list(executor.map(process_image, files))

    print(f"🎉 Optimization complete!")

if __name__ == "__main__":
    main()
