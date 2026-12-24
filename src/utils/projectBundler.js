/**
 * Zero-dependency browser ZIP exporter for Local IDE starter bundles.
 * Packages source code alongside `requirements.txt` / `package.json` and `README.md`.
 */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Creates a valid uncompressed (STORE) .zip Blob from UTF-8 file descriptors.
 * @param {Array<{ name: string, content: string }>} entries
 */
export function createZipBlob(entries = []) {
  const encoder = new TextEncoder();
  const localChunks = [];
  const centralChunks = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const dataBytes = encoder.encode(String(entry.content ?? ''));
    const crc = crc32(dataBytes);

    // Local file header (30 bytes + filename)
    const localHeader = new ArrayBuffer(30);
    const lv = new DataView(localHeader);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // STORE compression
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);

    localChunks.push(new Uint8Array(localHeader), nameBytes, dataBytes);

    // Central directory header (46 bytes + filename)
    const centralHeader = new ArrayBuffer(46);
    const cv = new DataView(centralHeader);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);

    centralChunks.push(new Uint8Array(centralHeader), nameBytes);
    offset += 30 + nameBytes.length + dataBytes.length;
  }

  const centralSize = centralChunks.reduce((acc, c) => acc + c.byteLength, 0);
  const eocd = new ArrayBuffer(22);
  const ev = new DataView(eocd);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localChunks, ...centralChunks, new Uint8Array(eocd)], {
    type: 'application/zip',
  });
}

function buildIdeReadme(runtimeInfo, sourceFilename) {
  const commands = (runtimeInfo?.ideCommands || []).join('\n');
  const reasons = (runtimeInfo?.reasons || []).map((r) => `- ${r}`).join('\n');
  return `# CodeAsthram Desktop Project

This project requires running on your computer:
${reasons || '- Desktop toolchain required'}

## Quick Start

1. Open this folder in **VS Code**, **PyCharm**, or **IntelliJ IDEA**.
2. Run in your terminal:

\`\`\`bash
${commands}
\`\`\`

Generated from CodeAsthram Studio (${sourceFilename}).
`;
}

export function buildLocalIdeProjectEntries(code = '', language = 'python', runtimeInfo = null) {
  const sourceFilename =
    runtimeInfo?.sourceFilename ||
    (language === 'java' ? 'Main.java' : language === 'javascript' ? 'script.js' : 'script.py');

  const entries = [
    { name: sourceFilename, content: String(code || '') },
    { name: 'README.md', content: buildIdeReadme(runtimeInfo, sourceFilename) },
  ];

  if (language === 'python' && runtimeInfo?.pipPackages?.length > 0) {
    entries.push({
      name: 'requirements.txt',
      content: `${runtimeInfo.pipPackages.join('\n')}\n`,
    });
  } else if (language === 'javascript' && runtimeInfo?.npmPackages?.length > 0) {
    const deps = Object.fromEntries(runtimeInfo.npmPackages.map((p) => [p, 'latest']));
    entries.push({
      name: 'package.json',
      content: JSON.stringify(
        {
          name: 'codeasthram-local-project',
          version: '1.0.0',
          type: 'module',
          scripts: { start: 'node script.js' },
          dependencies: deps,
        },
        null,
        2
      ),
    });
  }

  return entries;
}

export function downloadLocalIdeBundle({ code = '', language = 'python', runtimeInfo = null }) {
  if (typeof document === 'undefined' || typeof URL?.createObjectURL !== 'function') return false;
  const entries = buildLocalIdeProjectEntries(code, language, runtimeInfo);
  const blob = createZipBlob(entries);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `codeasthram-${language}-project.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

/**
 * Builds archive entries for all 3 simultaneous generated languages plus workspace XML.
 */
export function buildPolyglotEntries({ codes = {}, xmlText = '' } = {}) {
  const entries = [
    { name: 'script.py', content: String(codes.python || '# Empty Python workspace\n') },
    { name: 'script.js', content: String(codes.javascript || '// Empty JavaScript workspace\n') },
    { name: 'Main.java', content: String(codes.java || '// Empty Java workspace\n') },
    {
      name: 'README.md',
      content: `# CodeAsthram Polyglot Bundle\n\nGenerated simultaneously from one visual block project.\n\n## Run Locally\n- Python: \`python3 script.py\`\n- JavaScript: \`node script.js\`\n- Java: \`javac Main.java && java Main\`\n`,
    },
  ];
  if (xmlText && xmlText.includes('<block')) {
    entries.push({ name: 'workspace.xml', content: xmlText });
  }
  return entries;
}

/**
 * Exports all 3 simultaneous generated languages (`script.py`, `script.js`, `Main.java`)
 * plus optional `workspace.xml` and README inside a single ZIP archive.
 */
export function downloadPolyglotBundle({ codes = {}, xmlText = '' } = {}) {
  if (typeof document === 'undefined' || typeof URL?.createObjectURL !== 'function') return false;
  const entries = buildPolyglotEntries({ codes, xmlText });
  const blob = createZipBlob(entries);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'codeasthram-polyglot-project.zip';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
