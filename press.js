/* Surface press effect, same code as the previous homepage.
   Mode 3 = compression + cell glow + energy wave. Plain image if WebGL is missing or motion is reduced. */
function initSurface(band, MODE) {
    var img = band.querySelector('.surface-img');
    var canvas = band.querySelector('.surface-canvas');
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var gl = canvas.getContext('webgl', { premultipliedAlpha: false, antialias: true });
    if (!gl) return;
    var MAX = 4, FRAME_Y = 0.44, ZOOM = 1.08;
    var vs = 'attribute vec2 p;varying vec2 v;void main(){v=p*0.5+0.5;gl_Position=vec4(p,0.0,1.0);}';
    var fs = [
        'precision highp float;',
        'varying vec2 v;',
        'uniform sampler2D tex;',
        'uniform vec2 res;',
        'uniform vec4 crop;',
        'uniform vec4 presses[' + MAX + '];',
        'uniform float mode;',
        'uniform vec3 hold;',
        'float envDent(float t){ if(t<0.0) return 0.0; if(t<0.22) return smoothstep(0.0,0.22,t); float k=t-0.22; return exp(-k*3.6)*cos(k*5.0); }',
        'float envSquash(float t){ if(t<0.0) return 0.0; if(t<0.18) return smoothstep(0.0,0.18,t); float k=t-0.18; return exp(-k*3.2)*(cos(k*6.0)*0.85+0.15); }',
        'vec3 sampleTex(vec2 px){ vec2 uv=clamp(px/res,0.0,1.0); uv=crop.xy+uv*crop.zw;',
        '  vec3 c=texture2D(tex,uv).rgb;',
        '  float m=smoothstep(0.835,0.875,uv.x)*smoothstep(0.262,0.272,uv.y)*(1.0-smoothstep(0.374,0.382,uv.y));',
        '  if(m>0.0){ vec3 r=texture2D(tex,vec2(1.72-uv.x,uv.y)).rgb*(1.0-0.3*smoothstep(0.86,1.0,uv.x)); c=mix(c,r,m); }',
        '  return c; }',
        'void main(){',
        '  vec2 px=vec2(v.x,1.0-v.y)*res;',
        '  float H=res.y;',
        '  float yT=(0.385-crop.y)/crop.w*H;',
        '  float yB=H*1.02;',
        '  float cellTop=(0.385-crop.y)/crop.w*H, cellBot=(0.478-crop.y)/crop.w*H;',
        '  if(mode<0.5){',
        '    float R=min(res.x,res.y)*0.22; vec2 off=vec2(0.0); float shade=0.0;',
        '    for(int i=0;i<' + MAX + ';i++){ vec4 q=presses[i]; if(q.w<=0.0) continue;',
        '      vec2 d=px-q.xy; float r=length(d); float e=envDent(q.z)*q.w; float g=exp(-(r*r)/(R*R));',
        '      off+=(r>0.0?d/r:vec2(0.0))*g*e*18.0; shade+=g*e; }',
        '    vec3 c=sampleTex(px+off); c*=1.0-clamp(shade,0.0,1.0)*0.45; gl_FragColor=vec4(c,1.0); return;',
        '  }',
        '  float D=0.0; float squeeze=0.0; float glow=0.0; float wave=0.0;',
        '  for(int i=0;i<' + MAX + ';i++){ vec4 q=presses[i]; if(q.w<=0.0) continue;',
        '    float e=envSquash(q.z)*q.w;',
        '    float Rw=res.x*0.075;',
        '    float dx=px.x-q.x;',
        '    float gx=exp(-(dx*dx)/(Rw*Rw));',
        '    float depth=clamp((yB-px.y)/(yB-yT),0.0,1.0);',
        '    D+=H*0.07*e*gx*depth;',
        '    squeeze+=e*gx*(px.y>yT?1.0:0.0)*(1.0-depth*0.3);',
        '    glow+=max(e,0.0)*exp(-(dx*dx)/(Rw*Rw*1.6));',
        '    float front=abs(dx)-q.z*res.x*0.32;',
        '    wave+=exp(-(front*front)/(28.0*28.0))*exp(-q.z*1.4)*step(0.05,q.z)*q.w;',
        '  }',
        '  if(hold.z>0.0){',
        '    float Rw=res.x*0.075; float dx=px.x-hold.x; float gx=exp(-(dx*dx)/(Rw*Rw));',
        '    float depth=clamp((yB-px.y)/(yB-yT),0.0,1.0);',
        '    D+=H*0.07*hold.z*gx*depth;',
        '    squeeze+=hold.z*gx*(px.y>yT?1.0:0.0)*(1.0-depth*0.3);',
        '    glow+=hold.z*exp(-(dx*dx)/(Rw*Rw*1.6));',
        '  }',
        '  vec3 c=sampleTex(vec2(px.x,px.y-D));',
        '  c*=1.0-clamp(squeeze,0.0,1.0)*0.22;',
        '  float edge=exp(-pow((px.y-(yT+D*0.95))/3.0,2.0))*clamp(D/8.0,0.0,1.0);',
        '  c*=1.0-edge*0.35;',
        '  float sy=px.y-D;',
        '  float inCells=smoothstep(cellTop+2.0,cellTop+10.0,sy)*(1.0-smoothstep(cellBot-6.0,cellBot+6.0,sy));',
        '  if(mode>1.5){ c+=c*vec3(0.25,0.75,1.1)*clamp(glow,0.0,1.0)*0.85*inCells; }',
        '  if(mode>2.5){ c+=c*vec3(0.2,0.7,1.0)*clamp(wave,0.0,1.0)*0.9*inCells; }',
        '  gl_FragColor=vec4(c,1.0);',
        '}'
    ].join('\n');
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); return null; } return o; }
    var a = sh(gl.VERTEX_SHADER, vs), b = sh(gl.FRAGMENT_SHADER, fs);
    if (!a || !b) return;
    var prog = gl.createProgram(); gl.attachShader(prog, a); gl.attachShader(prog, b); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = { res: gl.getUniformLocation(prog, 'res'), crop: gl.getUniformLocation(prog, 'crop'), presses: gl.getUniformLocation(prog, 'presses'), mode: gl.getUniformLocation(prog, 'mode'), hold: gl.getUniformLocation(prog, 'hold') };
    gl.uniform1f(U.mode, MODE);
    var tex = gl.createTexture(), ready = false, W = 0, H = 0;
    function upload() {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); } catch (e) { return; }
        ready = true; resize(); band.classList.add('is-live');
    }
    function resize() {
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = band.clientWidth; H = band.clientHeight;
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
        var ia = img.naturalWidth / img.naturalHeight, ba = W / H, sx = 1, sy = 1;
        if (ba > ia) sy = ia / ba; else sx = ba / ia;
        var Z = Math.max(ZOOM, sy / 0.38);
        img.style.transform = 'scale(' + Z.toFixed(3) + ')';
        img.style.transformOrigin = '50% ' + (FRAME_Y * 100) + '%';
        var ux = 0.5, uy = (1 - sy) * FRAME_Y + sy * FRAME_Y;
        gl.uniform4f(U.crop, ux - 0.5 * sx / Z, uy - FRAME_Y * sy / Z, sx / Z, sy / Z);
        gl.uniform2f(U.res, W, H);
    }
    var start = performance.now(), presses = [], nextAuto = 0.8, spot = 1;
    var hold = { on: false, x: 0, tx: 0, amt: 0 }, lastHold = -10;
    function localX(e) { return e.clientX - band.getBoundingClientRect().left; }
    band.style.touchAction = 'pan-y';
    band.style.userSelect = 'none';
    function engage(e) { hold.on = true; hold.tx = Math.max(0, Math.min(W, localX(e))); if (hold.amt < 0.01) hold.x = hold.tx; }
    band.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') engage(e); });
    band.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'mouse' && !hold.on) engage(e);
        if (hold.on) hold.tx = Math.max(0, Math.min(W, localX(e)));
    });
    band.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse') return;
        engage(e);
        try { band.setPointerCapture(e.pointerId); } catch (err) {}
    });
    function release() {
        if (!hold.on) return;
        hold.on = false;
        var t = now();
        presses.push({ x: hold.x, y: H * 0.45, t0: t - 0.18 * hold.amt, s: hold.amt, held: true });
        if (presses.length > MAX) presses.shift();
        hold.amt = 0; lastHold = t;
        nextAuto = Math.max(nextAuto, t + 2.5);
    }
    band.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') release(); });
    band.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') release(); });
    band.addEventListener('pointercancel', release);
    band.addEventListener('lostpointercapture', function (e) { if (e.pointerType !== 'mouse') release(); });
    var SPOTS = [0.22, 0.5, 0.78], GAPS = [3, 3.5, 4, 4, 5];
    function now() { return (performance.now() - start) / 1000; }
    window.addEventListener('resize', function () { if (ready) resize(); });
    var visible = true;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(band);
    var data = new Float32Array(MAX * 4);
    function frame() {
        requestAnimationFrame(frame);
        if (!ready || !visible) return;
        var t = now();
        if (hold.on) {
            hold.amt += (1 - hold.amt) * 0.22;
            hold.x += (hold.tx - hold.x) * 0.3;
            nextAuto = Math.max(nextAuto, t + 2.5);
        }
        if (!hold.on && t > nextAuto) {
            var n; do { n = Math.floor(Math.random() * SPOTS.length); } while (n === spot); spot = n;
            presses.push({ x: W * (SPOTS[spot] + (Math.random() - 0.5) * 0.06), y: H * 0.45, t0: t, s: 1.0 });
            if (presses.length > MAX) presses.shift();
            nextAuto = t + GAPS[Math.floor(Math.random() * GAPS.length)];
        }
        presses = presses.filter(function (q) { return t - q.t0 < 3.5; });
        for (var i = 0; i < MAX; i++) { var q = presses[i]; data[i*4] = q ? q.x : 0; data[i*4+1] = q ? q.y : 0; data[i*4+2] = q ? t - q.t0 : 0; data[i*4+3] = q ? q.s : 0; }
        gl.uniform4fv(U.presses, data);
        gl.uniform3f(U.hold, hold.x, H * 0.45, hold.on ? hold.amt : 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (img.complete && img.naturalWidth) upload(); else img.addEventListener('load', upload);
    requestAnimationFrame(frame);
}
(function () { var band = document.getElementById('surface-band'); if (band) initSurface(band, 3); })();
