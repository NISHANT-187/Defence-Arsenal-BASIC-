import json

with open("data/world.geojson", "r", encoding="utf-8") as f:
    data = json.load(f)

for feature in data["features"]:
    props = feature["properties"]
    iso = props.get("ISO_A3") or props.get("iso_a3")
    if iso == "CHN":
        geom = feature["geometry"]
        coords = geom["coordinates"][1][0] # Polygon 1 outer ring
        print(f"Total points in CHN Poly 1: {len(coords)}")
        for idx in range(190, 225):
            if idx < len(coords):
                pt = coords[idx]
                print(f"Index: {idx} | Lon: {pt[0]:.4f} | Lat: {pt[1]:.4f}")
