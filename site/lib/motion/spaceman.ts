import { $$, world, type Scope } from "./scope";

/* The 3D spaceman guide. It is rendered once per frame off screen and copied into both places it appears
   (the corner guide and the black hole). three.js loads only when this runs, and if anything fails the
   drawn spaceman stays. Drag either one to spin it. */
export function initSpaceman(scope: Scope) {
  const SM = world.spin;
  for (const el of $$(".astro,.astro2")) {
    let px = 0, py = 0;
    scope.on<PointerEvent>(el, "pointerdown", (e) => {
      SM.drag = true;
      SM.moved = false;
      px = e.clientX;
      py = e.clientY;
      el.setPointerCapture(e.pointerId);
    });
    scope.on<PointerEvent>(el, "pointermove", (e) => {
      if (!SM.drag) return;
      const dx = e.clientX - px, dy = e.clientY - py;
      if (Math.abs(dx) + Math.abs(dy) > 4) SM.moved = true;
      SM.y += dx * 0.012;
      SM.x = Math.max(-1.3, Math.min(1.3, SM.x + dy * 0.012));
      px = e.clientX;
      py = e.clientY;
    });
    const up = () => (SM.drag = false);
    scope.on(el, "pointerup", up);
    scope.on(el, "pointercancel", up);
    /* a drag must not count as a click on the guide button */
    scope.on(el, "click", (e) => {
      if (!SM.moved) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      SM.moved = false;
    }, true);
  }

  void (async () => {
    try {
      const [THREE, { GLTFLoader }] = await Promise.all([import("three"), import("three/examples/jsm/loaders/GLTFLoader.js")]);
      if (scope.disposed) return;
      const gl = document.createElement("canvas");
      const R = new THREE.WebGLRenderer({ canvas: gl, alpha: true, antialias: true });
      R.setPixelRatio(1);
      R.setSize(420, 480, false);
      R.outputColorSpace = THREE.SRGBColorSpace;
      scope.add(() => R.dispose());
      const scene = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera(32, 420 / 480, 0.1, 100);
      cam.position.set(0, 0, 9);
      scene.add(new THREE.AmbientLight(0xffffff, 1.2 * Math.PI));
      const targets = $$<HTMLCanvasElement>("canvas.sm").map((c) => [c, c.getContext("2d")!] as const);

      const g = await new GLTFLoader().loadAsync("/models/spaceman.glb");
      if (scope.disposed) return;
      const model = new THREE.Group();
      const pivot = new THREE.Group();
      pivot.add(g.scene);
      pivot.rotation.set(-Math.PI / 2, -0.2, 2.2);
      model.add(pivot);
      const box = new THREE.Box3().setFromObject(pivot);
      const sz = box.getSize(new THREE.Vector3());
      pivot.position.sub(box.getCenter(new THREE.Vector3()));
      model.scale.setScalar(4 / Math.max(sz.x, sz.y, sz.z));
      scene.add(model);
      const mixer = g.animations[0] ? new THREE.AnimationMixer(g.scene) : null;
      if (mixer) mixer.clipAction(g.animations[0]).play();
      const clock = new THREE.Clock();

      document.documentElement.classList.add("sm3d");
      scope.add(() => document.documentElement.classList.remove("sm3d"));
      scope.tick(() => {
        mixer?.update(clock.getDelta());
        if (!SM.drag) SM.y += 0.006;
        model.rotation.y = SM.y + world.pointer.x * 0.5;
        model.rotation.x = SM.x + world.pointer.y * 0.3;
        R.render(scene, cam);
        for (const [c, x] of targets) {
          x.clearRect(0, 0, c.width, c.height);
          x.drawImage(gl, 0, 0, c.width, c.height);
        }
      });
    } catch (err) {
      console.warn("3D spaceman unavailable, using the drawn one.", err);
    }
  })();
}
