import json

with open("data/world.geojson", "r", encoding="utf-8") as f:
    data = json.load(f)

def get_bbox(coords, geom_type):
    min_lon, min_lat = 180.0, 90.0
    max_lon, max_lat = -180.0, -90.0
    all_pts = []
    
    if geom_type == "Polygon":
        for ring in coords:
            for pt in ring:
                lon, lat = pt[0], pt[1]
                min_lon = min(min_lon, lon)
                min_lat = min(min_lat, lat)
                max_lon = max(max_lon, lon)
                max_lat = max(max_lat, lat)
                all_pts.append((lon, lat))
    elif geom_type == "MultiPolygon":
        for poly in coords:
            for ring in poly:
                for pt in ring:
                    lon, lat = pt[0], pt[1]
                    min_lon = min(min_lon, lon)
                    min_lat = min(min_lat, lat)
                    max_lon = max(max_lon, lon)
                    max_lat = max(max_lat, lat)
                    all_pts.append((lon, lat))
    return (min_lon, min_lat, max_lon, max_lat), all_pts

for feature in data["features"]:
    props = feature["properties"]
    iso = props.get("ISO_A3") or props.get("iso_a3")
    if iso in ("IND", "PAK", "CHN"):
        bbox, pts = get_bbox(feature["geometry"]["coordinates"], feature["geometry"]["type"])
        print(f"ISO: {iso}, Name: {props.get('NAME')}, BBox: {bbox}")
        if iso == "IND":
            northern_pts = [p for p in pts if p[1] > 32.0]
            print(f"India has {len(northern_pts)} points above 32° N. Top 10 northernmost points:")
            for p in sorted(northern_pts, key=lambda x: x[1], reverse=True)[:10]:
                print(f"  Lon: {p[0]:.4f}, Lat: {p[1]:.4f}")
