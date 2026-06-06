import os

search_dir = r"C:\Users\Nishant kumar\.gemini\antigravity-ide"
print(f"Searching for 'world.geojson' in {search_dir}...")

found = []
for root, dirs, files in os.walk(search_dir):
    for f in files:
        if f == "world.geojson":
            path = os.path.join(root, f)
            size = os.path.getsize(path)
            print(f"Found: {path} (Size: {size} bytes)")
            found.append((path, size))

print(f"Search complete. Found {len(found)} matches.")
