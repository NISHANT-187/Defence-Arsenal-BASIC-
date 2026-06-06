import json

with open("data/world.geojson", "r", encoding="utf-8") as f:
    data = json.load(f)

ind_coords = []
chn_coords = []

for feature in data["features"]:
    props = feature["properties"]
    iso = props.get("ISO_A3") or props.get("iso_a3")
    if iso == "IND":
        ind_coords = feature["geometry"]["coordinates"][0]
    elif iso == "CHN":
        chn_coords = feature["geometry"]["coordinates"][1][0]

# Print the segments around our modification points
print("=== Updated IND coordinates around Aksai Chin ===")
found_start = False
for idx, pt in enumerate(ind_coords):
    if abs(pt[0] - 76.1928) < 0.01:
        found_start = True
    if found_start:
        print(f"  Index: {idx} | pt: {pt}")
        if abs(pt[0] - 78.9123) < 0.01:
            # print a couple more points for context
            for offset in range(1, 4):
                if idx + offset < len(ind_coords):
                    print(f"  Index: {idx + offset} | pt: {ind_coords[idx + offset]}")
            break

print("\n=== Updated CHN coordinates around Aksai Chin ===")
found_start = False
for idx, pt in enumerate(chn_coords):
    if abs(pt[0] - 78.9123) < 0.01 and abs(pt[1] - 34.3219) < 0.01:
        found_start = True
    if found_start:
        print(f"  Index: {idx} | pt: {pt}")
        if abs(pt[0] - 76.1928) < 0.01:
            # print a couple more points for context
            for offset in range(1, 4):
                if idx + offset < len(chn_coords):
                    print(f"  Index: {idx + offset} | pt: {chn_coords[idx + offset]}")
            break
