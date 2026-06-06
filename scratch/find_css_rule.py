with open("css/style.css", "r", encoding="utf-8") as f:
    for i, line in enumerate(f):
        if "ticker" in line.lower() or "footer" in line.lower() or "sys-health" in line.lower() or "bottom" in line.lower():
            print(f"Line {i+1}: {line.strip()}")
