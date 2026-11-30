from __future__ import annotations

import re
import subprocess
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

URL = 'https://ollama.com/download/OllamaSetup.exe'
OUTPUT = Path(r'D:\AI\OllamaSetup.exe')
PARTS = Path(r'D:\AI\OllamaSetup.parts')
SEGMENTS = Path(r'D:\AI\OllamaSetup.segments')
PART_COUNT = 16
WORKERS = 64
CHUNK_SIZE = 16 * 1024 * 1024
EXPECTED_TOTAL = 1953925384


def download_segment(key: str, start: int, end: int) -> None:
    target = SEGMENTS / key
    expected = end - start + 1
    existing = target.stat().st_size if target.exists() else 0
    if existing > expected:
        target.unlink()
        existing = 0
    if existing == expected:
        return
    with target.open('ab') as output:
        subprocess.run([
            'curl.exe', '-sS', '-L', '--fail', '--retry', '0', '--connect-timeout', '30',
            '-A', 'Mozilla/5.0', '-r', f'{start + existing}-{end}', URL,
        ], check=True, stdout=output)
    if target.stat().st_size != expected:
        raise RuntimeError(f'{key}: expected {expected}, got {target.stat().st_size}')


def main() -> None:
    PARTS.mkdir(parents=True, exist_ok=True)
    SEGMENTS.mkdir(parents=True, exist_ok=True)
    try:
        headers = subprocess.run(['curl.exe', '-sI', '-L', '--connect-timeout', '30', URL], check=True, capture_output=True, text=True).stdout
        sizes = re.findall(r'content-length:\s*(\d+)', headers, re.IGNORECASE)
        total = int(sizes[-1])
    except (subprocess.CalledProcessError, IndexError):
        total = EXPECTED_TOTAL
    part_size = (total + PART_COUNT - 1) // PART_COUNT
    part_jobs = [(index, index * part_size, min(total - 1, (index + 1) * part_size - 1)) for index in range(PART_COUNT)]
    segment_jobs = []
    for index, start, end in part_jobs:
        target = PARTS / f'part-{index:03d}'
        expected = end - start + 1
        existing = target.stat().st_size if target.exists() else 0
        if existing > expected:
            target.unlink()
            existing = 0
        cursor = start + existing
        segment_index = 0
        while cursor <= end:
            segment_end = min(end, cursor + CHUNK_SIZE - 1)
            segment_jobs.append((f'part-{index:03d}-segment-{segment_index:04d}', cursor, segment_end))
            cursor = segment_end + 1
            segment_index += 1
    print(f'Total: {total / 1024 / 1024:.1f} MiB; remaining segments: {len(segment_jobs)}', flush=True)
    started = time.time()
    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        futures = [pool.submit(download_segment, *job) for job in segment_jobs]
        while any(not future.done() for future in futures):
            done = sum(path.stat().st_size for path in PARTS.glob('part-*')) + sum(path.stat().st_size for path in SEGMENTS.glob('part-*'))
            print(f'Downloaded {done / 1024 / 1024:.1f} / {total / 1024 / 1024:.1f} MiB in {time.time() - started:.0f}s', flush=True)
            time.sleep(15)
        for future in futures:
            future.result()
    for index, start, end in part_jobs:
        target = PARTS / f'part-{index:03d}'
        with target.open('ab') as output:
            for key, _, _ in segment_jobs:
                if key.startswith(f'part-{index:03d}-'):
                    output.write((SEGMENTS / key).read_bytes())
                    (SEGMENTS / key).unlink()
        expected = end - start + 1
        if target.stat().st_size != expected:
            raise RuntimeError(f'{target.name}: expected {expected}, got {target.stat().st_size}')
    with OUTPUT.open('wb') as output:
        for index, _, _ in part_jobs:
            output.write((PARTS / f'part-{index:03d}').read_bytes())
    if OUTPUT.stat().st_size != total:
        raise RuntimeError('Final file size mismatch')
    print(f'Completed: {OUTPUT} ({total} bytes)', flush=True)


if __name__ == '__main__':
    main()
