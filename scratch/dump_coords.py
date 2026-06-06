import json

with open("data/world.geojson", "r", encoding="utf-8") as f:
    data = json.load(f)

for feature in data["features"]:
    props = feature["properties"]
    iso = props.get("ISO_A3") or props.get("iso_a3")
    if iso in ("IND", "PAK", "CHN"):
        geom = feature["geometry"]
        print(f"\n=================== {iso} ({props.get('NAME')}) ===================")
        print(f"Type: {geom['type']}")
        
        if geom["type"] == "Polygon":
            polys = [geom["coordinates"]]
        else:
            polys = geom["coordinates"]
            
        for p_idx, poly in enumerate(polys):
            print(f"Polygon {p_idx} outer ring length: {len(poly[0])}")
            for idx, pt in enumerate(poly[0]):
                # If the point is in the region of J&K / Ladakh / Aksai Chin or adjacent
                if pt and len(pt) >= 2 and pt[0] is not None and pt[1] is not None:
                    if 70 <= pt[0] <= 82 and 31 <= pt[1] <= 39:
                        print(f"  Index: {idx:3d} | Lon: {pt[0]:9.4f} | Lat: {pt[1]:9.4f}")
