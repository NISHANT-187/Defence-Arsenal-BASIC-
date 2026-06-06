import urllib.request
import json

url = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson"
print(f"Downloading 110m GeoJSON from {url}...")
try:
    with urllib.request.urlopen(url, timeout=30) as response:
        content = response.read().decode('utf-8')
    data = json.loads(content)
    
    for feature in data["features"]:
        props = feature["properties"]
        iso = props.get("ISO_A3") or props.get("iso_a3") or props.get("ADM0_A3")
        if iso == "IND":
            geom = feature["geometry"]
            coords = geom["coordinates"][0] if geom["type"] == "Polygon" else geom["coordinates"][0][0]
            print(f"110m IND geometry type: {geom['type']}, Main polygon coordinates length: {len(coords)}")
except Exception as e:
    print(f"Error: {e}")
