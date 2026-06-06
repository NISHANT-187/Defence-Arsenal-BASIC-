import json

with open("data/world.geojson", "r", encoding="utf-8") as f:
    data = json.load(f)

for feature in data["features"]:
    props = feature["properties"]
    iso = props.get("ISO_A3") or props.get("iso_a3")
    if iso == "IND":
        geom = feature["geometry"]
        coords = geom["coordinates"][0] if geom["type"] == "Polygon" else geom["coordinates"][0][0]
        # Let's print points where latitude is > 32
        northern_points = [(i, pt) for i, pt in enumerate(coords) if pt[1] > 32]
        print(f"Total points in IND boundary: {len(coords)}")
        print(f"Points above 32N: {len(northern_points)}")
        for idx, pt in northern_points:
            print(f"Index: {idx}, Lon: {pt[0]:.4f}, Lat: {pt[1]:.4f}")
