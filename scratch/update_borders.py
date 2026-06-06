import json

# Load world.geojson
with open("data/world.geojson", "r", encoding="utf-8") as f:
    data = json.load(f)

# Find IND and CHN features
ind_feat = None
chn_feat = None

for feature in data["features"]:
    props = feature["properties"]
    iso = props.get("ISO_A3") or props.get("iso_a3")
    if iso == "IND":
        ind_feat = feature
    elif iso == "CHN":
        chn_feat = feature

if not ind_feat or not chn_feat:
    print("Error: Could not find IND or CHN features!")
    exit(1)

# Modify IND borders
# India is a Polygon. The outer ring is coordinates[0].
ind_coords = ind_feat["geometry"]["coordinates"][0]

# Find the indices of [76.192848, 35.898403] and [78.9123, 34.3219]
idx_104 = -1
idx_105 = -1

for idx, pt in enumerate(ind_coords):
    if abs(pt[0] - 76.1928) < 0.01 and abs(pt[1] - 35.8984) < 0.01:
        idx_104 = idx
    elif abs(pt[0] - 78.9123) < 0.01 and abs(pt[1] - 34.3219) < 0.01:
        idx_105 = idx

print(f"India key indices: [76.1928] = {idx_104}, [78.9123] = {idx_105}")

if idx_104 == -1 or idx_105 == -1:
    print("Error: Could not find key boundary points in India coordinates!")
    exit(1)

# Aksai Chin points to insert between 76.1928 and 78.9123
aksai_chin_pts = [
    [ 77.8375, 35.4940 ], # Karakoram Pass
    [ 78.50, 35.65 ],
    [ 79.25, 35.85 ],
    [ 80.00, 35.60 ],
    [ 80.35, 35.25 ],
    [ 80.20, 34.50 ],
    [ 79.40, 34.35 ]
]

# Insert points into India's outer ring
if idx_104 < idx_105:
    new_ind_coords = ind_coords[:idx_104 + 1] + aksai_chin_pts + ind_coords[idx_105:]
else:
    # Handle wrap-around if any
    new_ind_coords = ind_coords[:idx_105] + list(reversed(aksai_chin_pts)) + ind_coords[idx_104:]

ind_feat["geometry"]["coordinates"][0] = new_ind_coords
print(f"India coords updated from length {len(ind_coords)} to {len(new_ind_coords)}")


# Modify CHN borders
# China is a MultiPolygon. Polygon 1 is coordinates[1]. Outer ring is coordinates[1][0].
chn_poly1_coords = chn_feat["geometry"]["coordinates"][1][0]

# Find indices of [78.9123, 34.3219] and [76.1928, 35.8984]
idx_209 = -1
idx_211 = -1

for idx, pt in enumerate(chn_poly1_coords):
    if abs(pt[0] - 78.9123) < 0.01 and abs(pt[1] - 34.3219) < 0.01:
        idx_209 = idx
    elif abs(pt[0] - 76.1928) < 0.01 and abs(pt[1] - 35.8984) < 0.01:
        idx_211 = idx

print(f"China key indices: [78.9123] = {idx_209}, [76.1928] = {idx_211}")

if idx_209 == -1 or idx_211 == -1:
    print("Error: Could not find key boundary points in China coordinates!")
    exit(1)

# Reverse of Aksai Chin points to insert between 78.9123 and 76.1928
reverse_aksai_chin_pts = list(reversed(aksai_chin_pts))

if idx_209 < idx_211:
    new_chn_coords = chn_poly1_coords[:idx_209 + 1] + reverse_aksai_chin_pts + chn_poly1_coords[idx_211:]
else:
    new_chn_coords = chn_poly1_coords[:idx_211] + aksai_chin_pts + chn_poly1_coords[idx_209:]

chn_feat["geometry"]["coordinates"][1][0] = new_chn_coords
print(f"China coords updated from length {len(chn_poly1_coords)} to {len(new_chn_coords)}")

# Save updated GeoJSON
with open("data/world.geojson", "w", encoding="utf-8") as f:
    json.dump(data, f, indent=2)

print("GeoJSON boundary modifications successfully written back to data/world.geojson")
