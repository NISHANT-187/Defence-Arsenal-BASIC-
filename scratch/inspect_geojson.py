import json

with open("data/world.geojson", "r", encoding="utf-8") as f:
    data = json.load(f)

for feature in data["features"]:
    props = feature["properties"]
    name = props.get("NAME") or props.get("name")
    iso = props.get("ISO_A3") or props.get("iso_a3")
    if iso in ("IND", "PAK", "CHN"):
        print(f"ISO: {iso}, Name: {name}, Geometry Type: {feature['geometry']['type']}")
