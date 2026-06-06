import json

with open("data/original_coords.json", "r", encoding="utf-8") as f:
    coords = json.load(f)

ind = coords["IND"]
print(f"Type: {ind['type']}")
print(f"Number of polygons: {len(ind['coordinates'])}")
for idx, poly in enumerate(ind["coordinates"]):
    print(f"  Polygon {idx} outer ring length: {len(poly[0])}")
    # Print bbox
    min_lon = min(pt[0] for pt in poly[0])
    max_lon = max(pt[0] for pt in poly[0])
    min_lat = min(pt[1] for pt in poly[0])
    max_lat = max(pt[1] for pt in poly[0])
    print(f"    BBox: ({min_lon:.2f}, {min_lat:.2f}, {max_lon:.2f}, {max_lat:.2f})")
    
    # Check if this is the main landmass (has coords in Kashmir, lat > 32)
    kashmir_pts = [pt for pt in poly[0] if pt[1] > 32]
    if kashmir_pts:
        print(f"    Has {len(kashmir_pts)} points above 32N. Top 5 northernmost:")
        for pt in sorted(kashmir_pts, key=lambda x: x[1], reverse=True)[:5]:
            print(f"      Lon: {pt[0]:.4f}, Lat: {pt[1]:.4f}")
