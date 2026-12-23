// Loads the scene. Online it comes as small compressed files (scripts/pack_web.py); on your own computer as one plain file.
export async function loadScene(progress) {
  const meta = await fetch('scene.json').then(r => { if (!r.ok) throw Error('scene.json ' + r.status); return r.json(); });
  if (!meta.pack) return [meta, await fetch('scene.bin').then(r => { if (!r.ok) throw Error('scene.bin ' + r.status); return r.arrayBuffer(); })];
  const { size, files } = meta.pack, bin = new ArrayBuffer(size), all = files.reduce((a, f) => a + f.bytes, 0); let got = 0, next = 0;
  const one = async f => {
    const r = await fetch(f.name); if (!r.ok) throw Error(f.name + ' ' + r.status);
    const count = new TransformStream({ transform(c, to) { got += c.byteLength; progress(got / all); to.enqueue(c); } });
    const b = new Uint8Array(await new Response(r.body.pipeThrough(count).pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); let at = 0;
    for (const [kind, o, n, ...m] of f.blocks) {
      if (kind === 'b') { new Uint8Array(bin, o, n).set(b.subarray(at, at + n)); at += n; continue; }
      const count = kind === 'p' ? n / 3 : n, read = put => { let v = 0; for (let i = 0, a = at, e = a + count, c = e + count, d = c + count; i < count; i++) { const z = (b[a + i] | b[e + i] << 8 | b[c + i] << 16 | b[d + i] << 24) >>> 0; v += (z >>> 1) ^ -(z & 1); put(i, v); } at += count * 4; };
      if (kind === 'i') { const out = new Uint32Array(bin, o, n); read((i, v) => out[i] = v); } else { const out = new Float32Array(bin, o, n); for (let a = 0; a < 3; a++) { const lo = m[a], step = m[a + 3]; read((i, v) => out[i * 3 + a] = v * step + lo); } }
    }
  };
  await Promise.all(Array.from({ length: 3 }, async () => { while (next < files.length) await one(files[next++]); })); // three at a time
  return [meta, bin];
}
