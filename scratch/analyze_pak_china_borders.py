import json

with open("data/world.geojson", "r", encoding="utf-8") as f:
    data = json.load(f)

for feature in data["features"]:
    props = feature["properties"]
    iso = props.get("ISO_A3") or props.get("iso_a3")
    if iso in ("PAK", "CHN"):
        geom = feature["geometry"]
        print(f"\n--- {iso} ({props.get('NAME')}) ---")
        if geom["type"] == "Polygon":
            polys = [geom["coordinates"]]
        else:
            polys = geom["coordinates"]
            
            for p_idx, poly in enumerate(polys):
                if not poly or not isinstance(poly, list):
                    continue
                ring = poly[0]
                if not ring or not isinstance(ring, list):
                    continue
                kashmir_pts = []
                for i, pt in enumerate(ring):
                    if pt and isinstance(pt, list) and len(pt) >= 2 and pt[0] is not None and pt[1] is not None:
                        if 70 <= pt[0] <= 82 and 31 <= pt[1] <= 39:
                            kashmir_pts.append((i, pt))
                if kashmir_pts:
                    print(f"Polygon {p_idx} has {len(kashmir_pts)} points in Kashmir region. Top 15:")
                    for idx, pt in sorted(kashmir_pts, key=lambda x: (x[1][1], x[1][0]), reverse=True)[:15]:
                        print(f"  Index: {idx}, Lon: {pt[0]:.4f}, Lat: {pt[1]:.4f}")
