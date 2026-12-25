// Katı cisim fiziği (cannon-es): ağırlık, çarpışma, sekme, sürtünme
import * as C from 'cannon-es';
import * as K from './core.js';
const H = 1 / 60;
export function makeWorld({ g = 17, friction = .5, bounce = .25 } = {}) {
  const w = new C.World({ gravity: new C.Vec3(0, -g, 0) }); w.allowSleep = true; w.solver.iterations = 12; w.defaultContactMaterial.friction = friction; w.defaultContactMaterial.restitution = bounce;
  const list = new Set(); let acc = 0;
  const api = {
    w,
    ground(y = 0) { const b = new C.Body({ mass: 0, shape: new C.Plane() }); b.quaternion.setFromEuler(-Math.PI / 2, 0, 0); b.position.y = y; w.addBody(b); return b; },
    // Durağan ya da hareketli (kinematik) kutulardan oluşan gövde: [genişlik, yükseklik, derinlik, x, y, z]
    boxes(l, o = {}) { const b = new C.Body({ mass: 0, type: o.kinematic ? C.Body.KINEMATIC : C.Body.STATIC }); for (const [a, h, d, x, y, z] of l) b.addShape(new C.Box(new C.Vec3(a / 2, h / 2, d / 2)), new C.Vec3(x, y, z)); if (o.pos) b.position.copy(o.pos); if (o.quat) b.quaternion.copy(o.quat); w.addBody(b); return b; },
    add(mesh, shape, o = {}) {
      const s = shape.r ? new C.Sphere(shape.r) : new C.Box(new C.Vec3(...shape.box.map(q => q / 2))), b = new C.Body({ mass: o.mass || 1, shape: s, linearDamping: o.damp ?? .08, angularDamping: o.spin ?? .25 });
      b.position.copy(o.pos || mesh.position); b.quaternion.copy(mesh.quaternion); if (o.vel) b.velocity.set(...o.vel); b.sleepSpeedLimit = .25; b.sleepTimeLimit = .4; if (o.asleep) b.sleep(); w.addBody(b); const e = { mesh, b }; list.add(e); return e;
    },
    remove(e) { if (!e || !list.delete(e)) return; w.removeBody(e.b); },
    shift: 0, // yol kayması: cisimler yol çerçevesinde, çizim ekran çerçevesinde
    before: null
  };
  K.scope.onUpdate(dt => { acc = Math.min(acc + dt, .1); while (acc > H - 1e-6) { api.before?.(H); w.step(H); acc -= H; } for (const { mesh, b } of list) { mesh.position.set(b.position.x - api.shift, b.position.y, b.position.z); mesh.quaternion.copy(b.quaternion); } });
  return api;
}
// Kasanın yerel koordinatlarında taban, dört duvar ve görünmez kapak
export const BED = [[2.4, .3, 1.8, 1.08, .06, 0], [2.6, 2.6, .3, 1.08, 1.2, 1], [2.6, 2.6, .3, 1.08, 1.2, -1], [.3, 2.6, 2, -.22, 1.2, 0], [.3, 2.6, 2, 2.28, 1.2, 0]];
