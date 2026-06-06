import json

# Load original 110m coordinates
with open("data/original_coords_110m.json", "r", encoding="utf-8") as f:
    orig = json.load(f)

# Extract original coordinate lists
ind_orig_coords = orig["IND"]["coordinates"]
pak_orig_coords = orig["PAK"]["coordinates"]
chn_orig_coords = orig["CHN"]["coordinates"]

# Define LOC points for Pakistan/India boundary
loc_points = [
    [ 72.920025, 36.720007 ],
    [ 72.35, 36.60 ],
    [ 72.55, 36.15 ],
    [ 73.10, 35.45 ],
    [ 73.30, 34.90 ],
    [ 73.48, 34.35 ],
    [ 73.60, 33.80 ],
    [ 73.75, 33.15 ],
    [ 74.05, 32.85 ],
    [ 74.35, 32.30 ],
    [ 74.405929, 31.692639 ]
]

# Define Aksai Chin outer boundary points (Johnson Line claim)
aksai_chin_points = [
    [ 77.8375, 35.4940 ],
    [ 78.50, 35.65 ],
    [ 79.25, 35.85 ],
    [ 80.00, 35.60 ],
    [ 80.35, 35.25 ],
    [ 80.20, 34.50 ],
    [ 79.40, 34.35 ]
]

# 1. India Official View coordinates
# For PAK (Polygon): slice index 9 to 58, then append the LOC points to Pakistan boundary
pak_claimed_coords = [ pak_orig_coords[0][9:59] + loc_points ]

# For CHN (MultiPolygon): in Polygon 1 outer ring, replace index 210 with the Aksai Chin outer boundary points (reversed order)
chn_poly1_orig = chn_orig_coords[1][0]
aksai_chin_chn_insert = list(reversed(aksai_chin_points))
chn_poly1_claimed = chn_poly1_orig[:210] + aksai_chin_chn_insert + chn_poly1_orig[211:]

chn_claimed_coords = [chn_orig_coords[0]] + [[chn_poly1_claimed] + chn_orig_coords[1][1:]] + chn_orig_coords[2:]

# For IND (Polygon): replace index 90 to 98 with LOC insert + Aksai Chin insert
ind_orig_ring = ind_orig_coords[0]
# From [74.405929, 31.692639] (idx 89) to [78.912269, 34.321936] (idx 98)
# We insert the POK outer boundary points (original Pak coords index 59 to 65 and 0 to 8) and Aksai Chin outer boundary points
pok_outer_points = pak_orig_coords[0][59:66] + pak_orig_coords[0][0:8]
ind_claimed_insert = pok_outer_points + aksai_chin_points

ind_claimed_coords = [ ind_orig_ring[:90] + ind_claimed_insert + ind_orig_ring[98:] ]


# Build final JSON structure
boundary_views = {
    "international": {
        "IND": {
            "type": orig["IND"]["type"],
            "coordinates": ind_orig_coords
        },
        "PAK": {
            "type": orig["PAK"]["type"],
            "coordinates": pak_orig_coords
        },
        "CHN": {
            "type": orig["CHN"]["type"],
            "coordinates": chn_orig_coords
        }
    },
    "india_official": {
        "IND": {
            "type": orig["IND"]["type"],
            "coordinates": ind_claimed_coords
        },
        "PAK": {
            "type": orig["PAK"]["type"],
            "coordinates": pak_claimed_coords
        },
        "CHN": {
            "type": orig["CHN"]["type"],
            "coordinates": chn_claimed_coords
        }
    }
}

with open("data/boundary_views.json", "w", encoding="utf-8") as f:
    json.dump(boundary_views, f, indent=2)

print("Successfully compiled and saved data/boundary_views.json")
