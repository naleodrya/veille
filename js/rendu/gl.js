// Petites fonctions WebGL2, sans bibliothèque.

/** Demande un programme sans attendre : la carte graphique en prépare plusieurs à la fois. Renvoie de quoi le récupérer. */
function lancer(gl, sommets, fragments) {
  const p = gl.createProgram();
  const nuanceurs = [[gl.VERTEX_SHADER, sommets], [gl.FRAGMENT_SHADER, fragments]].map(([type, source]) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(p, s);
    return s;
  });
  gl.linkProgram(p);
  return () => finir(gl, p, nuanceurs);
}

function finir(gl, p, nuanceurs) {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
    for (const s of nuanceurs) if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`Nuanceur invalide : ${gl.getShaderInfoLog(s)}`);
    throw new Error(`Programme invalide : ${gl.getProgramInfoLog(p)}`);
  }
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
  for (let i = 0; i < n; i++) {
    const nom = gl.getActiveUniform(p, i).name;
    u[nom.replace('[0]', '')] = gl.getUniformLocation(p, nom);
  }
  return { p, u };
}

export const programme = (gl, sommets, fragments) => lancer(gl, sommets, fragments)();

/** Tous d'un coup : { nom: [sommets, fragments] } → { nom: programme }. Interroger le premier avant d'avoir lancé le dernier les ferait attendre un par un. */
export function programmes(gl, sources) {
  const lances = Object.entries(sources).map(([nom, [s, f]]) => [nom, lancer(gl, s, f)]);
  return Object.fromEntries(lances.map(([nom, recuperer]) => [nom, recuperer()]));
}

/** Le format le plus riche que l'appareil sait dessiner : lumière au-delà de 1 pour un vrai halo. */
export function formatLumiere(gl) {
  const riche = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  if (riche) {
    const essai = toile(gl, 4, 4, { interne: gl.RGBA16F, type: gl.HALF_FLOAT });
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    liberer(gl, essai);
    if (ok) return { interne: gl.RGBA16F, type: gl.HALF_FLOAT, riche: true };
  }
  return { interne: gl.RGBA8, type: gl.UNSIGNED_BYTE, riche: false };
}

export function toile(gl, l, h, format) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, format.interne, l, h, 0, gl.RGBA, format.type, null);
  for (const [cle, val] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ]) gl.texParameteri(gl.TEXTURE_2D, cle, val);
  const tampon = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, tampon);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  return { texture, tampon, l, h };
}

export function liberer(gl, t) {
  if (!t) return;
  gl.deleteTexture(t.texture);
  gl.deleteFramebuffer(t.tampon);
}
