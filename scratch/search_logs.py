import json

log_path = r"C:\Users\Nishant kumar\.gemini\antigravity-ide\brain\58879812-975f-4160-a52f-0da57c406dc5\.system_generated\logs\transcript.jsonl"

found_lines = 0
with open(log_path, "r", encoding="utf-8", errors="ignore") as f:
    for i, line in enumerate(f):
        if "python" in line.lower() or "geojson" in line.lower() or "kashmir" in line.lower():
            found_lines += 1
            # Try to load json and print a summary
            try:
                obj = json.loads(line)
                print(f"Line {i} - Type: {obj.get('type')}, Source: {obj.get('source')}")
                content = str(obj.get('content', ''))[:300]
                print(f"  Content: {content}")
                if 'tool_calls' in obj:
                    for tc in obj['tool_calls']:
                        print(f"  Tool Call: {tc.get('name')}, Args: {str(tc.get('args'))[:200]}")
            except Exception as e:
                print(f"Line {i} (invalid json): {line[:200]}")
            
            if found_lines >= 30:
                print("Truncating search after 30 matches.")
                break
