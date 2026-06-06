import json

with open("data/original_coords_110m.json", "r") as f:
    coords = json.load(f)

for iso in ("IND", "PAK", "CHN"):
    geom = coords[iso]
    print(f"\n=== {iso} ({geom['type']}) ===")
    if geom["type"] == "Polygon":
        polys = [geom["coordinates"]]
    else:
        polys = geom["coordinates"]
        
    for p_idx, poly in enumerate(polys):
        ring = poly[0]
        print(f"Polygon {p_idx} outer ring length: {len(ring)}")
        k_pts = [(i, pt) for i, pt in enumerate(ring) if 70 <= pt[0] <= 82 and 31 <= pt[1] <= 39]
        if k_pts:
            print(f"  {len(k_pts)} points in Kashmir:")
            for idx, pt in k_pts:
                print(f"    Index: {idx:3d} | pt: {pt}")
