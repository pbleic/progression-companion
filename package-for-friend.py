"""Verify built Mac applications and create ZIPs for personal sharing."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import hashlib
import json
import plistlib
import os
import stat
import struct
import subprocess
import sys
import tempfile
import argparse

ROOT = Path(__file__).resolve().parent
VERSION = json.loads((ROOT / 'package.json').read_text())['version']
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('input', nargs='?', type=Path, default=ROOT / 'dist')
parser.add_argument('--arch', action='append', choices=['arm64', 'x64'])
ARGS = parser.parse_args()
INPUT = ARGS.input.resolve()
OUTPUT = ROOT / 'dist' / f'Share-with-friend-{VERSION}'
APP = 'Progression Companion.app/Contents/'


def verify_code(data):
    """Check embedded code-page digests, not Apple trust or Gatekeeper acceptance."""
    ncmds = struct.unpack_from('<I', data, 16)[0]
    offset = 32
    signed = False
    for _ in range(ncmds):
        command, size = struct.unpack_from('<II', data, offset)
        if command == 0x1d:  # LC_CODE_SIGNATURE
            start, length = struct.unpack_from('<II', data, offset + 8)
            signature = data[start:start + length]
            count = struct.unpack_from('>I', signature, 8)[0]
            for index in range(count):
                kind, position = struct.unpack_from('>II', signature, 12 + index * 8)
                if kind != 0:
                    continue
                directory = signature[position:]
                hash_offset, _, _, slots, limit = struct.unpack_from('>IIIII', directory, 16)
                hash_size, hash_type, _, page_power = struct.unpack_from('BBBB', directory, 36)
                assert hash_type in (1, 2, 3), f'Unsupported signature digest {hash_type}'
                digest = hashlib.sha1 if hash_type == 1 else hashlib.sha256
                for page in range(slots):
                    block = data[page * (1 << page_power):min((page + 1) * (1 << page_power), limit)]
                    recorded = directory[hash_offset + page * hash_size:hash_offset + (page + 1) * hash_size]
                    assert digest(block).digest()[:hash_size] == recorded, 'Invalid embedded code-page digest'
                signed = True
        offset += size
    return signed


def verify_archive(file, arch):
    with ZipFile(file) as archive:
        assert archive.testzip() is None, 'ZIP CRC failure'
        names = set(archive.namelist())
        plist = plistlib.loads(archive.read(APP + 'Info.plist'))
        assert plist['CFBundleIdentifier'] == 'com.progressioncompanion.app'
        assert plist['CFBundleShortVersionString'] == VERSION
        assert plist['LSMinimumSystemVersion'] == '12.0'
        executable = APP + 'MacOS/' + plist['CFBundleExecutable']
        assert archive.getinfo(executable).external_attr >> 16 & 0o111, 'Missing executable permission'
        icon = plist['CFBundleIconFile']
        if not icon.endswith('.icns'):
            icon += '.icns'
        assert archive.read(APP + 'Resources/' + icon) == (ROOT / 'build/progression-neck.icns').read_bytes()
        links = 0
        binaries = 0
        signatures = 0
        for entry in archive.infolist():
            assert not entry.filename.startswith('/') and '..' not in Path(entry.filename).parts
            mode = entry.external_attr >> 16
            if stat.S_ISLNK(mode):
                target = archive.read(entry).decode()
                if entry.filename == 'Applications':
                    assert target == '/Applications'
                    continue
                assert target and not target.startswith('/'), 'Unexpected absolute bundle symlink'
                import posixpath
                resolved = posixpath.normpath(posixpath.join(posixpath.dirname(entry.filename), target))
                for _ in range(20):
                    parts = resolved.split('/')
                    for end in range(1, len(parts) + 1):
                        prefix = '/'.join(parts[:end])
                        if prefix in names and stat.S_ISLNK(archive.getinfo(prefix).external_attr >> 16):
                            target = archive.read(prefix).decode()
                            assert not target.startswith('/')
                            resolved = posixpath.normpath(posixpath.join(posixpath.dirname(prefix), target, *parts[end:]))
                            break
                    else:
                        assert resolved in names or resolved + '/' in names, f'Broken framework symlink: {entry.filename}'
                        break
                else:
                    raise AssertionError('Framework symlink cycle')
                links += 1
                continue
            if entry.is_dir():
                continue
            with archive.open(entry) as stream:
                header = stream.read(8)
            if header[:4] == b'\xcf\xfa\xed\xfe':
                expected = 0x100000c if arch == 'arm64' else 0x1000007
                assert struct.unpack_from('<I', header, 4)[0] == expected, f'Wrong architecture: {entry.filename}'
                signatures += verify_code(archive.read(entry))
                binaries += 1
        assert binaries >= 10 and links >= 3, 'Incomplete Electron runtime'
        if arch == 'arm64':
            assert signatures == binaries, 'Missing Apple Silicon executable ad-hoc signature'
        required = ['chords.js', 'presets.js', 'vendor/tonal.js', 'vendor/TONAL-LICENSE.txt', 'vendor/chords-db.js', 'vendor/CHORDS-DB-LICENSE.txt', 'app.js', 'electron-main.cjs', 'index.html', 'styles.css', 'README.md', 'INSTALL-MAC.md', 'COPYRIGHT.txt', 'build/progression-neck.png']
        with tempfile.TemporaryDirectory(prefix='progression-verify-') as temp:
            asar = Path(temp) / 'app.asar'
            asar.write_bytes(archive.read(APP + 'Resources/app.asar'))
            check = """
const fs = require('fs'), path = require('path'), asar = require('@electron/asar');
const [archive, root, ...files] = process.argv.slice(1);
for(const file of files) {
  if(!asar.extractFile(archive,file).equals(fs.readFileSync(path.join(root,file)))) throw Error('Stale bundled file: '+file);
}
const metadata=JSON.parse(asar.extractFile(archive,'package.json'));
if(metadata.version!==JSON.parse(fs.readFileSync(path.join(root,'package.json'))).version)throw Error('Stale packaged version');
if(metadata.main!=='electron-main.cjs')throw Error('Wrong application entry point');
"""
            subprocess.run(['node', '-e', check, str(asar), str(ROOT), *required], cwd=ROOT, check=True)
        return {'architecture': arch, 'version': VERSION, 'minimum_macos': '12.0', 'mach_o_files': binaries,
                'framework_symlinks': links, 'valid_embedded_code_digests': signatures,
                'bundled_source_files_match': True, 'zip_crc': 'pass',
                'native_mac_launch': 'NOT TESTED', 'apple_gatekeeper': 'NOT TESTED',
                'developer_id_signed': False, 'notarized': False}


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    instructions = (ROOT / 'INSTALL-MAC.md').read_bytes()
    results = []
    for arch in ARGS.arch or ['arm64', 'x64']:
        filename = f'Progression-Companion-{VERSION}-{arch}-unsigned.zip'
        bundle = INPUT / ('mac-arm64' if arch == 'arm64' else 'mac') / 'Progression Companion.app'
        assert bundle.is_dir(), f'Missing built application: {bundle}'
        destination = OUTPUT / filename
        # electron-builder's Linux ZIP target dereferences framework links. Archive
        # the original bundle explicitly so Finder recreates its native structure.
        with ZipFile(destination, 'w', compression=ZIP_DEFLATED, compresslevel=6) as archive:
            for directory, directories, files in os.walk(bundle, followlinks=False):
                folder = Path(directory)
                archive.write(folder, folder.relative_to(bundle.parent).as_posix() + '/')
                for name in directories[:] + files:
                    file = folder / name
                    if file.is_symlink():
                        link = ZipInfo(file.relative_to(bundle.parent).as_posix())
                        link.create_system = 3
                        link.external_attr = (stat.S_IFLNK | 0o777) << 16
                        archive.writestr(link, os.readlink(file))
                        if name in directories:
                            directories.remove(name)
                    elif file.is_file():
                        archive.write(file, file.relative_to(bundle.parent).as_posix())
            archive.writestr('START HERE.txt', instructions)
            link = ZipInfo('Applications')
            link.create_system = 3
            link.external_attr = (stat.S_IFLNK | 0o755) << 16
            archive.writestr(link, '/Applications')
        result = verify_archive(destination, arch)
        with ZipFile(destination) as archive:
            assert archive.testzip() is None
            assert archive.read('START HERE.txt') == instructions
            assert stat.S_ISLNK(archive.getinfo('Applications').external_attr >> 16)
        result['filename'] = filename
        with destination.open('rb') as stream:
            result['sha256'] = hashlib.file_digest(stream, 'sha256').hexdigest()
        results.append(result)
        print(json.dumps(result), flush=True)
    (OUTPUT / 'START HERE.txt').write_bytes(instructions)
    (OUTPUT / 'SHA256SUMS.txt').write_text(''.join(f"{r['sha256']}  {r['filename']}\n" for r in results))
    (OUTPUT / 'PACKAGE-CHECKS.json').write_text(json.dumps(results, indent=2) + '\n')
    print(f'Ready for personal sharing: {OUTPUT}')


if __name__ == '__main__':
    main()
