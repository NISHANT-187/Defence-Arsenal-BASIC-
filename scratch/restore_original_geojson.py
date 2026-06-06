import json

# Load original coordinates
with open("data/original_coords_110m.json", "r", encoding="utf-8") as f:
    original = json.load(f)

# Load world.geojson
with open("data/world.geojson", "r", encoding="utf-8") as f:
    world = json.load(f)

restored_count = 0
for feature in world["features"]:
    props = feature["properties"]
    iso = props.get("ISO_A3") or props.get("iso_a3") or props.get("ADM0_A3")
    if iso in original:
        feature["geometry"]["type"] = original[iso]["type"]
        feature["geometry"]["coordinates"] = original[iso]["coordinates"]
        print(f"Restored original geometry for {iso} ({props.get('NAME')})")
        restored_count += 1

if restored_count > 0:
    with open("data/world.geojson", "w", encoding="utf-8") as f:
        json.dump(world, f, indent=2)
    print("Successfully restored world.geojson to its original state.")
else:
    print("Error: No features were restored.")
