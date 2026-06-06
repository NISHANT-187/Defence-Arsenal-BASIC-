import re

with open("css/style.css", "r", encoding="utf-8") as f:
    content = f.read()

ids = re.findall(r'#[\w\-]+', content)
print("All ID selectors in CSS:")
for i in sorted(set(ids)):
    print(f"  {i}")
