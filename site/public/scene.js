// A field of services. A change lands, a shockwave crosses it, past incidents light up.
(function () {
  const canvas = document.getElementById('field');
  if (!canvas || !window.THREE) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return; }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x222222, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-9, 16, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20 });
  scene.add(sun);

  // Large enough that no edge of the field is ever in view.
  const N = 71;
  const geometry = new THREE.BoxGeometry(0.86, 1, 0.86);
  const calm = new THREE.Color(0x262628), wave = new THREE.Color(0xc6ff00), hot = new THREE.Color(0xff2e88);
  const incidents = [[-3, -1], [2, -3], [4, 2], [-1, 4], [-5, 3]];
  const group = new THREE.Group();
  const field = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ roughness: 0.75 }), N * N);
  field.castShadow = field.receiveShadow = true;
  field.frustumCulled = false;
  const dummy = new THREE.Object3D(), color = new THREE.Color();
  const blocks = [];
  for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) {
    const px = x - (N - 1) / 2, pz = z - (N - 1) / 2;
    const incident = incidents.some(([a, b]) => a === px && b === pz);
    const base = 0.35 + 0.5 * Math.abs(Math.sin(px * 12.9898 + pz * 78.233));
    blocks.push({ px, pz, base, incident, lit: 0 });
  }
  group.add(field);
  scene.add(group);

  let ripples = [{ x: 0, z: 0, born: 0 }];
  let pointer = { x: 0, y: 0 }, hover = null, last = 0;
  const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.6), hit = new THREE.Vector3();

  function locate(e) {
    const r = canvas.getBoundingClientRect();
    pointer = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 };
    ray.setFromCamera(pointer, camera);
    return ray.ray.intersectPlane(ground, hit) ? group.worldToLocal(hit.clone()) : null;
  }
  canvas.addEventListener('pointermove', (e) => { hover = locate(e); });
  canvas.addEventListener('pointerleave', () => { hover = null; });
  canvas.addEventListener('pointerdown', (e) => {
    const p = locate(e);
    if (p) ripples = [...ripples.slice(-3), { x: p.x, z: p.z, born: last }];
    if (still) draw(last);
  });

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.set(0, w < 700 ? 30 : 17, w < 700 ? 34 : 21);
    camera.lookAt(0, -2.5, 1);
    camera.updateProjectionMatrix();
    if (still) draw(last);
  }

  function draw(t) {
    last = t;
    if (!still && (!ripples.length || t - ripples[ripples.length - 1].born > 7)) ripples = [{ x: 0, z: 0, born: t }];
    group.rotation.y = Math.PI / 4 + pointer.x * 0.06;
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      let push = 0;
      for (const r of ripples) {
        const radius = still ? 6 : (t - r.born) * 5;
        const d = Math.hypot(b.px - r.x, b.pz - r.z);
        const band = Math.max(0, 1 - Math.abs(d - radius) / 1.6) * Math.max(0, 1 - radius / 34);
        push = Math.max(push, band);
        if (b.incident && band > 0.2) b.lit = 1;
      }
      const near = hover ? Math.max(0, 1 - Math.hypot(b.px - hover.x, b.pz - hover.z) / 2.4) : 0;
      if (!still) b.lit = Math.max(0, b.lit - 0.0045);
      const h = b.base + push * 1.7 + near * 0.9 + (b.incident ? 0.7 + b.lit * 1.6 : 0);
      dummy.position.set(b.px, h / 2, b.pz);
      dummy.scale.set(1, h, 1);
      dummy.updateMatrix();
      field.setMatrixAt(i, dummy.matrix);
      color.copy(calm).lerp(wave, Math.min(1, push * 0.9));
      if (b.incident) color.lerp(hot, 0.35 + b.lit * 0.65);
      field.setColorAt(i, color);
    }
    field.instanceMatrix.needsUpdate = true;
    field.instanceColor.needsUpdate = true;
    renderer.render(scene, camera);
  }

  new ResizeObserver(resize).observe(canvas);
  resize();
  if (!still) {
    let visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
    renderer.setAnimationLoop((ms) => { if (visible) draw(ms / 1000); });
  }
})();
