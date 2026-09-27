import { Fn, If, vec2, vec4, Loop, float, time, Break, vec3, screenUV } from "three/tsl";
import { Mesh, MeshBasicNodeMaterial, OrthographicCamera, PlaneGeometry, Scene, WebGPURenderer } from "three/webgpu";

export async function initMandelBrot(container) {
  // ------------ SETUP RENDERER --------------------
  const WIDTH = window.innerWidth;
  const HEIGHT = window.innerHeight;

  const renderer = new WebGPURenderer();
  renderer.setSize(WIDTH, HEIGHT);
  renderer.setPixelRatio(1);
  renderer.init();

  container.appendChild(renderer.domElement);

  // ----------- SETUP SIMULATION ------------------
  const mandelbrot = Fn(() => {
    const centerReal = -0.743643887037151;
    const centerImag = 0.13182590420533;

    const cycleLength = 40.0; // tune to just before visual breakdown
    const t = time.mod(cycleLength);

    // zoom grows exponentially with time — halves the view every ~2 seconds
    const zoomSpeed = 0.35;

    const viewHeight = float(2.5).mul(t.mul(-zoomSpeed).exp());

    const aspect = float(WIDTH).div(HEIGHT);
    const viewWidth = viewHeight.mul(aspect);

    const cReal = float(centerReal).add(screenUV.x.sub(0.5).mul(viewWidth));
    const cImag = float(centerImag).add(screenUV.y.sub(0.5).mul(viewHeight));
    const c = vec2(cReal, cImag);

    const z = vec2(0, 0).toVar();
    let iter = float(0).toVar();

    Loop(500, ({ i }) => {
      const x = z.x.mul(z.x).sub(z.y.mul(z.y));
      const y = z.x.mul(z.y).mul(2.0);
      z.assign(vec2(x, y).add(c));

      If(z.length().greaterThan(2.0), () => {
        iter.assign(i.toFloat());
        Break();
      });
    });

    let finalColor = vec4(vec3(iter.div(500)), 1).toVar();
    return finalColor;
  })();

  // ------------ SETUP SCENE ----------------------
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const plane = new PlaneGeometry(2, 2);
  const material = new MeshBasicNodeMaterial();
  material.fragmentNode = mandelbrot;
  const mesh = new Mesh(plane, material);
  scene.add(mesh);
  mesh.frustumCulled = false;


  renderer.setAnimationLoop((now) => {
    renderer.render(scene, camera);
  })

  return () => {
    renderer.setAnimationLoop(null);

    plane.dispose();
    material.dispose();
    scene.remove(mesh);
    renderer.dispose();
  }
}
