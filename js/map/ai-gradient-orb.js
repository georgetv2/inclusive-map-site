// Gradient orb adapted from the supplied shader; no React or Three.js dependency.
(()=>{
const fragmentShader="\r\n  precision highp float;\r\n\r\n  uniform float iTime;\r\n  uniform vec3 iResolution;\r\n  uniform float hue;\r\n  uniform float rot;\r\n  uniform float noiseScale;\r\n  uniform float innerRadius;\r\n\r\n  varying vec2 vUv;\r\n\r\n  // --- YIQ color space hue rotation ---\r\n\r\n  vec3 rgb2yiq(vec3 c) {\r\n    return vec3(\r\n      dot(c, vec3(0.299, 0.587, 0.114)),\r\n      dot(c, vec3(0.596, -0.274, -0.322)),\r\n      dot(c, vec3(0.211, -0.523, 0.312))\r\n    );\r\n  }\r\n\r\n  vec3 yiq2rgb(vec3 c) {\r\n    return vec3(\r\n      c.x + 0.956 * c.y + 0.621 * c.z,\r\n      c.x - 0.272 * c.y - 0.647 * c.z,\r\n      c.x - 1.106 * c.y + 1.703 * c.z\r\n    );\r\n  }\r\n\r\n  vec3 adjustHue(vec3 color, float hueDeg) {\r\n    float hueRad = radians(hueDeg);\r\n    vec3 yiq = rgb2yiq(color);\r\n    float cosA = cos(hueRad);\r\n    float sinA = sin(hueRad);\r\n    yiq.yz = vec2(yiq.y * cosA - yiq.z * sinA, yiq.y * sinA + yiq.z * cosA);\r\n    return yiq2rgb(yiq);\r\n  }\r\n\r\n  // --- 3D simplex noise (hash-based) ---\r\n\r\n  vec3 hash33(vec3 p3) {\r\n    p3 = fract(p3 * vec3(0.1031, 0.11369, 0.13787));\r\n    p3 += dot(p3, p3.yxz + 19.19);\r\n    return -1.0 + 2.0 * fract(vec3(p3.x + p3.y, p3.x + p3.z, p3.y + p3.z) * p3.zyx);\r\n  }\r\n\r\n  float snoise3(vec3 p) {\r\n    const float K1 = 0.333333333;\r\n    const float K2 = 0.166666667;\r\n    vec3 i = floor(p + (p.x + p.y + p.z) * K1);\r\n    vec3 d0 = p - (i - (i.x + i.y + i.z) * K2);\r\n    vec3 e = step(vec3(0.0), d0 - d0.yzx);\r\n    vec3 i1 = e * (1.0 - e.zxy);\r\n    vec3 i2 = 1.0 - e.zxy * (1.0 - e);\r\n    vec3 d1 = d0 - (i1 - K2);\r\n    vec3 d2 = d0 - (i2 - K1);\r\n    vec3 d3 = d0 - 0.5;\r\n    vec4 h = max(0.6 - vec4(dot(d0, d0), dot(d1, d1), dot(d2, d2), dot(d3, d3)), 0.0);\r\n    vec4 n = h * h * h * h * vec4(\r\n      dot(d0, hash33(i)),\r\n      dot(d1, hash33(i + i1)),\r\n      dot(d2, hash33(i + i2)),\r\n      dot(d3, hash33(i + 1.0))\r\n    );\r\n    return dot(vec4(31.316), n);\r\n  }\r\n\r\n  // --- Orb rendering ---\r\n\r\n  vec4 extractAlpha(vec3 colorIn) {\r\n    float a = max(max(colorIn.r, colorIn.g), colorIn.b);\r\n    return vec4(colorIn.rgb / (a + 1e-5), a);\r\n  }\r\n\r\n  const vec3 baseColor0 = vec3(0.239, 0.353, 1.0);   // blue\r\n  const vec3 baseColor1 = vec3(0.616, 0.0, 1.0);     // purple\r\n  const vec3 baseColor2 = vec3(1.0, 0.373, 0.122);   // orange\r\n  const vec3 baseColor3 = vec3(0.0, 0.0, 0.0);       // black\r\n\r\n  float light1(float intensity, float attenuation, float dist) {\r\n    return intensity / (1.0 + dist * attenuation);\r\n  }\r\n\r\n  float light2(float intensity, float attenuation, float dist) {\r\n    return intensity / (1.0 + dist * dist * attenuation);\r\n  }\r\n\r\n  vec4 draw(vec2 uv) {\r\n    vec3 color0 = adjustHue(baseColor0, hue);\r\n    vec3 color1 = adjustHue(baseColor1, hue);\r\n    vec3 color2 = adjustHue(baseColor2, hue);\r\n    vec3 color3 = adjustHue(baseColor3, hue);\r\n\r\n    float len = length(uv);\r\n    float invLen = len > 0.0 ? 1.0 / len : 0.0;\r\n\r\n    float pulse = sin(iTime * 1.5) * 0.02;\r\n\r\n    float n0 = snoise3(vec3(uv * noiseScale, iTime * 0.5)) * 0.5 + 0.5;\r\n\r\n    float r0 = mix(mix(innerRadius + pulse, 1.0, 0.4), mix(innerRadius + pulse, 1.0, 0.6), n0);\r\n\r\n    float d0 = distance(uv, (r0 * invLen) * uv);\r\n    float v0 = light1(1.0, 10.0, d0);\r\n    v0 *= smoothstep(r0 * 1.05, r0, len);\r\n    float cl = cos(atan(uv.y, uv.x) + iTime * 2.0) * 0.5 + 0.5;\r\n\r\n    float a = iTime * -1.0;\r\n    vec2 pos = vec2(cos(a), sin(a)) * r0;\r\n    float d = distance(uv, pos);\r\n    float v1 = light2(1.5, 5.0, d);\r\n    v1 *= light1(1.0, 50.0, d0);\r\n\r\n    float v2 = smoothstep(1.0, mix(innerRadius, 1.0, n0 * 0.5), len);\r\n    float v3 = smoothstep(innerRadius, mix(innerRadius, 1.0, 0.5), len);\r\n\r\n    vec3 col = mix(color1, color2, cl);\r\n    col = mix(col, color0, n0);\r\n    col = mix(color3, col, v0);\r\n    col = (col + v1) * v2 * v3;\r\n    col = clamp(col, 0.0, 1.0);\r\n\r\n    return extractAlpha(col);\r\n  }\r\n\r\n  void main() {\r\n    vec2 center = iResolution.xy * 0.5;\r\n    float size = min(iResolution.x, iResolution.y);\r\n    vec2 uv = (vUv * iResolution.xy - center) / size * 2.0;\r\n\r\n    float s = sin(rot);\r\n    float c = cos(rot);\r\n    uv = vec2(c * uv.x - s * uv.y, s * uv.x + c * uv.y);\r\n\r\n    vec4 col = draw(uv);\r\n    gl_FragColor = vec4(col.rgb * col.a, col.a);\r\n  }\r\n";

  const orb = document.querySelector('#ai-chat-bubble .ai-siri-orb');
  if (!orb) return;
  const desktop = matchMedia('(min-width: 769px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let canvas, gl, program, frame = 0, last = 0, time = 0;
  function init() {
    canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.round(48 * Math.min(devicePixelRatio || 1, 1.5));
    canvas.setAttribute('aria-hidden', 'true');
    gl = canvas.getContext('webgl', {alpha:false, antialias:false, depth:false, stencil:false, preserveDrawingBuffer:false});
    if (!gl) return false;
    const shader = (type, text) => {
      const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { gl.deleteShader(s); throw new Error('Orb shader unavailable'); }
      return s;
    };
    try {
      const vertex = shader(gl.VERTEX_SHADER, 'attribute vec2 position; varying vec2 vUv; void main(){ vUv=(position+1.0)*0.5; gl_Position=vec4(position,0.0,1.0); }');
      const pixel = shader(gl.FRAGMENT_SHADER, fragmentShader);
      program = gl.createProgram(); gl.attachShader(program, vertex); gl.attachShader(program, pixel); gl.linkProgram(program);
      gl.deleteShader(vertex); gl.deleteShader(pixel);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
      gl.useProgram(program);
      const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, 'position'); gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.uniform3f(gl.getUniformLocation(program,'iResolution'),canvas.width,canvas.height,1);
      gl.uniform1f(gl.getUniformLocation(program,'hue'),0);
      gl.uniform1f(gl.getUniformLocation(program,'noiseScale'),0.65);
      gl.uniform1f(gl.getUniformLocation(program,'innerRadius'),0.1);
      canvas.addEventListener('webglcontextlost', event => {event.preventDefault();cancelAnimationFrame(frame);frame=0;orb.classList.remove('gradient-orb-ready');});
      canvas.addEventListener('webglcontextrestored', () => {canvas.remove();canvas=null;gl=null;sync();});
      orb.appendChild(canvas); orb.classList.add('gradient-orb-ready');
      return true;
    } catch (_) { return false; }
  }
  function draw() {
    gl.uniform1f(gl.getUniformLocation(program,'iTime'),time);
    gl.uniform1f(gl.getUniformLocation(program,'rot'),time*0.3);
    gl.clearColor(10/255,10/255,10/255,1);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function tick(now) {
    if (now-last >= 1000/30) {time += Math.min((now-last)/1000,0.1);last=now;draw();}
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);frame=0;
    if (!desktop.matches || document.hidden) return;
    if (!canvas && !init()) return;
    if (!gl || gl.isContextLost()) return;
    draw();
    if (!reduced.matches) {last=performance.now();frame=requestAnimationFrame(tick);}
  }
  desktop.addEventListener('change',sync); reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',()=>cancelAnimationFrame(frame));
  window.addEventListener('pageshow',sync);
  sync();

})();
