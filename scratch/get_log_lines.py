import json

log_path = r"C:\Users\Nishant kumar\.gemini\antigravity-ide\brain\58879812-975f-4160-a52f-0da57c406dc5\.system_generated\logs\transcript.jsonl"

indices = [242, 316]
with open(log_path, "r", encoding="utf-8", errors="ignore") as f:
    for i, line in enumerate(f):
        if i in indices:
            print(f"=== LINE {i} ===")
            try:
                obj = json.loads(line)
                if 'tool_calls' in obj:
                    for tc in obj['tool_calls']:
                        print(f"Tool: {tc.get('name')}")
                        print(f"Args: {json.dumps(tc.get('args'), indent=2)}")
            except Exception as e:
                print(f"Error parsing JSON: {e}")
