// Loads the scene. Online it comes as small compressed files (scripts/pack_web.py); on your own computer as one plain file.
// bytes(got, all) and unpacked(fraction) report how far it is; breathe() lets the page move while we work
const wait = ms => new Promise(r => setTimeout(r, ms));
/** One extra file. Online a .bin is compressed and called .pack; pictures stay as they are */
let packed = ''; // set when the scene says it is the packed copy: the version, for the address
export async function loadFile(name) {
  for (let n = 0; ; n++) try {
    const r = await fetch(packed ? name.replace(/bin$/, 'pack') + packed : name, n ? { cache: 'reload' } : undefined); if (!r.ok) throw Error(name + ' ' + r.status);
    return packed && name.endsWith('bin') ? await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : await r.arrayBuffer();
  } catch (e) { if (n >= 4) throw e; await wait(1000 * 2 ** n); }
}
export async function loadScene(bytes = () => { }, unpacked = () => { }, breathe = async () => { }) {
  const get = async (f, cache) => { const r = await fetch(f, cache && { cache }); if (!r.ok) throw Error(f + ' ' + r.status); return r; };
  const again = async f => { for (let n = 0; ; n++) try { return await f(n); } catch (e) { if (n >= 4) throw e; await wait(1000 * 2 ** n); } }; // a short break in the connection should not end it
  let meta = await again(() => get('scene.json?007f6083').then(r => r.json()));
  if (!meta.pack) { // one plain file
    const r = await get('scene.bin'), size = +r.headers.get('content-length'); if (!size) return [meta, await r.arrayBuffer()];
    const out = new Uint8Array(size), rd = r.body.getReader(); let at = 0; for (let c; !(c = await rd.read()).done;) { out.set(c.value, at); at += c.value.length; bytes(at, size); await breathe(); }
    if (at !== size) throw Error('scene.bin is incomplete'); unpacked(1); return [meta, out.buffer];
  }
  packed = '?' + meta.pack.meta.name.split('?')[1];
  const all = meta.pack.meta.bytes + meta.pack.files.reduce((a, f) => a + f.bytes, 0); let got = 0, next = 0, ready = 0;
  const open = f => again(async n => { // download one file and undo the compression
    let mine = 0; try {
      const r = await get(f.name, n ? 'reload' : undefined), count = new TransformStream({ transform(c, to) { mine += c.byteLength; got += c.byteLength; bytes(Math.min(got, all), all); to.enqueue(c); } });
      return new Uint8Array(await new Response(r.body.pipeThrough(count).pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    } catch (e) { got -= mine; throw e; }
  });
  meta = JSON.parse(new TextDecoder().decode(await open(meta.pack.meta)));
  const { size, files } = meta.pack, bin = new ArrayBuffer(size);
  const one = async f => {
    const b = await open(f); let at = 0;
    for (const [kind, o, n, ...m] of f.blocks) {
      await breathe(); const start = at;
      if (kind === 'b') { new Uint8Array(bin, o, n).set(b.subarray(at, at + n)); at += n; } else {
        const count = kind === 'p' ? n / 3 : n, read = put => { let v = 0; for (let i = 0, a = at, e = a + count, c = e + count, d = c + count; i < count; i++) { const z = (b[a + i] | b[e + i] << 8 | b[c + i] << 16 | b[d + i] << 24) >>> 0; v += (z >>> 1) ^ -(z & 1); put(i, v); } at += count * 4; };
        if (kind === 'i') { const out = new Uint32Array(bin, o, n); read((i, v) => out[i] = v); } else { const out = new Float32Array(bin, o, n); for (let a = 0; a < 3; a++) { const lo = m[a], step = m[a + 3]; read((i, v) => out[i * 3 + a] = v * step + lo); } }
      }
      ready += at - start; unpacked(Math.min(.999, ready / size));
    }
  };
  await Promise.all(Array.from({ length: 3 }, async () => { while (next < files.length) await one(files[next++]); })); // three at a time
  unpacked(1); return [meta, bin];
}
