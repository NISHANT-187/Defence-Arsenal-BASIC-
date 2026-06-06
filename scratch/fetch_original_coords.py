import urllib.request
import json
import os

url = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson"
output_path = "data/original_coords.json"

print(f"Downloading original GeoJSON from {url}...")
try:
    with urllib.request.urlopen(url, timeout=30) as response:
        content = response.read().decode('utf-8')
    
    data = json.loads(content)
    print("Download complete. Extracting original coordinates...")
    
    original = {}
    for feature in data["features"]:
        props = feature["properties"]
        iso = props.get("ISO_A3") or props.get("iso_a3") or props.get("ADM0_A3")
        if iso in ("IND", "PAK", "CHN"):
            original[iso] = {
                "type": feature["geometry"]["type"],
                "coordinates": feature["geometry"]["coordinates"]
            }
            print(f"Found original coordinates for {iso} (Type: {feature['geometry']['type']})")
            
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(original, f, indent=2)
        
    print(f"Successfully saved original coordinates to {output_path}")

except Exception as e:
    print(f"Error fetching original GeoJSON: {e}")
