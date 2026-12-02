#!/usr/bin/env python3
import os
import zipfile

EXCLUDE_DIRS = {
    'node_modules',
    'dist',
    '.git',
    'downloads',
    '__pycache__',
    'release',
    'web-dist',
}

EXCLUDE_FILES = {
    '.env',
    '.env.local',
    '.DS_Store',
}

def build_distribution_zip(root_dir='.', output_path='public/downloads/clearledger-distribution.zip'):
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    added = 0
    with zipfile.ZipFile(output_path, 'w', compression=zipfile.ZIP_DEFLATED) as zf:
        for dirpath, dirnames, filenames in os.walk(root_dir):
            dirnames[:] = [d for d in sorted(dirnames) if d not in EXCLUDE_DIRS]
            for fname in sorted(filenames):
                if fname in EXCLUDE_FILES or fname.endswith('.log'):
                    continue
                full_path = os.path.join(dirpath, fname)
                rel_path = os.path.relpath(full_path, root_dir)
                if rel_path == output_path:
                    continue
                zf.write(full_path, arcname=os.path.join('clearledger', rel_path))
                added += 1
    size_kb = os.path.getsize(output_path) / 1024.0
    print(f'Created {output_path} ({added} files, {size_kb:.1f} KB)')

if __name__ == '__main__':
    build_distribution_zip()
