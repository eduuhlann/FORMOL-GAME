/* ---------------------------------------------------------------
   CRIATURA · materiais e shaders
   Pele: relevo procedural (poros, rugas, cicatriz queloide) por derivadas de tela,
   veias e manchas cadavéricas, rugosidade/umidade por região, espalhamento
   subsuperficial aproximado e translucidez nas partes finas; pulsação de veias;
   brasa nas cicatrizes quando o foco da lanterna o queima.
   --------------------------------------------------------------- */
const CRIATURA_MAT = (() => {
  const U = {
    uTempo: { value: 0 }, uQueima: { value: 0 }, uAgito: { value: 0 }, uLuz: { value: 0 },
    uRelevo: { value: 0.0006 }, uSSS: { value: new THREE.Color(...CRIATURA_CFG.pele.sss) },
    uBalanco: { value: new THREE.Vector3() }, uBarra: { value: 0.7 },
    uOmbroD: { value: new THREE.Vector3() }, uOmbroE: { value: new THREE.Vector3() }, uPupila: { value: 1 }
  };
  const RUIDO = `
    float cr_h(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float cr_vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(cr_h(i), cr_h(i + vec3(1,0,0)), f.x), mix(cr_h(i + vec3(0,1,0)), cr_h(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(cr_h(i + vec3(0,0,1)), cr_h(i + vec3(1,0,1)), f.x), mix(cr_h(i + vec3(0,1,1)), cr_h(i + vec3(1,1,1)), f.x), f.y), f.z); }
    float cr_fbm(vec3 p){ return cr_vn(p) * 0.5 + cr_vn(p * 2.07 + 3.1) * 0.28 + cr_vn(p * 4.13 + 7.7) * 0.14 + cr_vn(p * 8.3 + 1.3) * 0.08; }
    vec3 cr_relevo(vec3 sp, vec3 sn, float h, float esc){
      vec3 sx = dFdx(sp), sy = dFdy(sp), r1 = cross(sy, sn), r2 = cross(sn, sx);
      float det = dot(sx, r1); vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2) * esc;
      return normalize(abs(det) * sn - grad);
    }`;

  function pele() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
          attribute vec4 aSup; attribute float aPulso; varying vec4 vSup; varying vec3 vRest; uniform float uTempo, uAgito;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vSup = aSup; vRest = position;
          float cr_pul = aPulso * (0.5 + 0.5 * sin(uTempo * (4.2 + uAgito * 5.0) + position.y * 34.0));
          transformed += objectNormal * (cr_pul * 0.0012 + aSup.z * sin(uTempo * 1.1 + position.x * 80.0 + position.y * 55.0) * 0.0002);`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec4 vSup; varying vec3 vRest; uniform float uTempo, uQueima, uLuz, uRelevo; uniform vec3 uSSS;` + RUIDO)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float cr_lod = clamp(1.0 - length(fwidth(vRest)) * 70.0, 0.0, 1.0);
          float cr_veia = smoothstep(0.03, 0.0, abs(cr_fbm(vRest * 36.0) - 0.5)) * (0.3 + 0.7 * vSup.z);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.7, 0.72, 0.95), cr_veia * 0.5 * cr_lod);
          diffuseColor.rgb *= 0.86 + 0.26 * cr_fbm(vRest * 13.0);
          float cr_q = uQueima * (0.3 + vSup.w);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.1, 0.07), cr_q * 0.5);`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = vSup.x * (1.0 - 0.38 * vSup.y * smoothstep(0.38, 0.72, cr_fbm(vRest * 21.0)));`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          float cr_alt = cr_fbm(vRest * 75.0) * 0.6 + cr_vn(vRest * 520.0) * 0.12 - smoothstep(0.7, 0.76, cr_vn(vRest * 300.0)) * 0.18;
          cr_alt += vSup.w * cr_fbm(vRest * 48.0) * 2.4 + cr_veia * 0.5;
          normal = cr_relevo(-vViewPosition, normal, cr_alt, uRelevo * cr_lod);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += vec3(1.0, 0.32, 0.08) * uQueima * vSup.w * smoothstep(0.55, 0.78, cr_fbm(vRest * 64.0 + uTempo * 0.5)) * 0.7;`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          reflectedLight.directDiffuse += reflectedLight.directDiffuse * uSSS * (0.35 + vSup.z);
          float cr_borda = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
          reflectedLight.indirectDiffuse += uSSS * cr_borda * vSup.z * uLuz * 0.3;`);
    };
    return m;
  }

  const CAMISOLA_DISCARD = `
    float cr_barra = uBarra + (cr_fbm(vec3(vRest.x * 26.0, 1.3, vRest.z * 26.0)) - 0.45) * 0.26 + (cr_vn(vec3(atan(vRest.x, vRest.z) * 4.0, 0.0, 2.0)) - 0.5) * 0.12;
    if (vRest.y < cr_barra) discard;
    if (cr_fbm(vRest * 23.0) > 0.7) discard;
    if (vRest.z < -0.015 && vRest.y > 0.92 && abs(vRest.x + (cr_vn(vRest * 28.0) - 0.5) * 0.05) < 0.052) discard;
    if (vRest.y > 1.5 - vRest.x * 0.95 + 0.05 * smoothstep(0.0, -0.1, vRest.z) + (cr_vn(vRest * 40.0) - 0.5) * 0.05) discard;
    if (min(distance(vRest, uOmbroD), distance(vRest, uOmbroE)) < 0.088 + (cr_vn(vRest * 50.0) - 0.5) * 0.02) discard;`;
  function camisola() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });
    const vert = s => s
      .replace('#include <common>', `#include <common>
        attribute float aPend; varying vec3 vRest; uniform vec3 uBalanco; uniform float uTempo;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vRest = position;
        float cr_p = aPend * aPend;
        transformed.xz += (uBalanco.xz + vec2(sin(uTempo * 2.1 + position.x * 12.0), cos(uTempo * 1.7 + position.z * 14.0)) * 0.01) * cr_p;
        transformed.y += uBalanco.y * cr_p;`);
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = vert(sh.vertexShader);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vRest; uniform float uBarra; uniform vec3 uOmbroD, uOmbroE;` + RUIDO)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>` + CAMISOLA_DISCARD)
        .replace('#include <color_fragment>', `#include <color_fragment>
          diffuseColor.rgb *= 0.9 + 0.1 * sin(vRest.x * 1400.0) * sin(vRest.y * 1400.0);
          diffuseColor.rgb *= 0.8 + 0.3 * cr_fbm(vRest * 9.0);`);
    };
    const prof = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    prof.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = vert(sh.vertexShader);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vRest; uniform float uBarra; uniform vec3 uOmbroD, uOmbroE;` + RUIDO)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>` + CAMISOLA_DISCARD);
    };
    return { m, prof };
  }

  function couro() {
    const t = tex(256, 256, (g, w, h) => {
      g.fillStyle = '#3a2a1e'; g.fillRect(0, 0, w, h);
      grime(g, w, h, 40, 'rgba(20,14,10,A)', 6, 40, .6); grime(g, w, h, 16, 'rgba(120,90,60,A)', 4, 18, .25);
      for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(12,8,6,${rand(.3, .7)})`; g.lineWidth = rand(.5, 1.5); g.beginPath(); const x = rand(0, w), y = rand(0, h); g.moveTo(x, y); g.lineTo(x + rand(-14, 14), y + rand(-5, 5)); g.stroke(); }
      g.fillStyle = 'rgba(200,180,140,.35)'; for (let x = 6; x < w; x += 12) { g.fillRect(x, 10, 3, 2); g.fillRect(x, h - 12, 3, 2); }   // costura
    });
    const mp = deriveMaps(t, 4, 0.45, 0.8);
    return new THREE.MeshStandardMaterial({ map: t, normalMap: mp.normalMap, roughnessMap: mp.roughnessMap, roughness: 1, vertexColors: true });
  }
  const metal = () => new THREE.MeshStandardMaterial({ color: 0x6e6a62, metalness: 0.85, roughness: 0.42 });
  const gaze = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });

  // olho: córnea opaca leitosa, esclera amarelada com vasos, íris quase apagada; pupila controlada por uniforme
  function olho() {
    const t = tex(256, 128, (g, w, h) => {
      g.fillStyle = '#8f876f'; g.fillRect(0, 0, w, h);
      grime(g, w, h, 30, 'rgba(160,120,90,A)', 6, 30, .35);
      for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(${rand(120, 170) | 0},30,30,${rand(.25, .6)})`; g.lineWidth = rand(.4, 1.3); g.beginPath(); let x = rand(0, w), y = rand(0, h); g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += rand(-9, 9); y += rand(-6, 6); g.lineTo(x, y); } g.stroke(); }
      const cx = 64, cy = 64;
      const ir = g.createRadialGradient(cx, cy, 2, cx, cy, 27); ir.addColorStop(0, '#6d7473'); ir.addColorStop(0.55, '#8b8f86'); ir.addColorStop(0.9, '#5b5e57'); ir.addColorStop(1, 'rgba(90,92,86,0)');
      g.fillStyle = ir; g.beginPath(); g.arc(cx, cy, 27, 0, 7); g.fill();
      const nv = g.createRadialGradient(cx, cy, 0, cx, cy, 36); nv.addColorStop(0, 'rgba(196,204,200,.75)'); nv.addColorStop(0.45, 'rgba(180,188,184,.45)'); nv.addColorStop(1, 'rgba(170,176,172,0)');
      g.fillStyle = nv; g.beginPath(); g.arc(cx, cy, 36, 0, 7); g.fill();   // névoa da córnea queimada
      speckle(g, w, h, 900, .08);
    });
    const m = new THREE.MeshPhysicalMaterial({ map: t, color: 0xb0aca0, roughness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.06 });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uPupila;')
        .replace('#include <map_fragment>', `#include <map_fragment>
          { vec2 cr_d = vec2((vMapUv.x - 0.25) * 256.0, (vMapUv.y - 0.5) * 128.0); float cr_r = length(cr_d);
            diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.42, 0.42, 0.44), diffuseColor.rgb, smoothstep(uPupila * 3.2, uPupila * 3.2 + 1.4, cr_r)); }`);
    };
    return m;
  }
  const dentes = () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.3 });

  return { U, pele, camisola, couro, metal, gaze, olho, dentes };
})();
