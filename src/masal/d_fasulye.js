import { THREE } from './motor.js';
export default { id: 'fasulye', renk: 0xcccccc, maket() { return new THREE.Group(); }, kur(o) { o.gok([0x8fc9ee, 0xc6e6f5, 0xfff0d2]); o.yer({ x0: -8, x1: 10 }); }, async oyna(o) { await o.yuru(5); } };
