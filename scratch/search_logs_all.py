import json

log_path = r"C:\Users\Nishant kumar\.gemini\antigravity-ide\brain\58879812-975f-4160-a52f-0da57c406dc5\.system_generated\logs\transcript.jsonl"

with open(log_path, "r", encoding="utf-8", errors="ignore") as f:
    for i, line in enumerate(f):
        if "world.geojson" in line.lower() and ("replace" in line.lower() or "write_to_file" in line.lower() or "run_command" in line.lower() or "python" in line.lower()):
            try:
                obj = json.loads(line)
                print(f"Line {i} - Type: {obj.get('type')}, Source: {obj.get('source')}")
                if 'tool_calls' in obj:
                    for tc in obj['tool_calls']:
                        print(f"  Tool: {tc.get('name')}")
                        args_str = str(tc.get('args'))
                        print(f"  Args: {args_str[:500]}...")
            except Exception as e:
                pass
