export const fruit = [
  { name: "Cherry", radius: 0.15, mass: 0.1, color: "#ff4444", score: 1 },
  { name: "Strawberry", radius: 0.22, mass: 0.2, color: "#ff6666", score: 3 },
  { name: "Grape", radius: 0.28, mass: 0.3, color: "#9933ff", score: 6 },
  { name: "Dekopon", radius: 0.35, mass: 0.4, color: "#ff9933", score: 10 },
  { name: "Persimmon", radius: 0.42, mass: 0.5, color: "#ff6600", score: 15 },
  { name: "Apple", radius: 0.5, mass: 0.7, color: "#cc0000", score: 21 },
  { name: "Pear", radius: 0.58, mass: 0.9, color: "#ffff66", score: 28 },
  { name: "Peach", radius: 0.68, mass: 1.2, color: "#ff99cc", score: 36 },
  { name: "Pineapple", radius: 0.8, mass: 1.6, color: "#ffff00", score: 45 },
  { name: "Melon", radius: 0.95, mass: 2.2, color: "#99ff33", score: 55 },
  { name: "Watermelon", radius: 1.15, mass: 3.0, color: "#006600", score: 66 },
];
import gearbox from "gearbox2d";
export const limit = 1.05,
  floor = 6,
  width = 4,
  dt = 1 / 60;
export class Game {
  constructor(random = Math.random) {
    this.random = random;
    this.world = gearbox.createWorld();
    this.world.setGravity(0, 13);
    this.world.setHasRestitution(true);
    this.world.setHasFriction(true);
    this.world.onCollisionStart = (a, b) => this.contacts.push([a, b]);
    this.reset();
  }
  roll() {
    return Math.floor(this.random() * 5);
  }
  reset(starter = true) {
    this.world.clear();
    this.items = new Map();
    this.contacts = [];
    this.id = 1;
    this.score = this.cooldown = this.chain = this.chainTime = this.warning = 0;
    this.over = false;
    this.current = 0;
    this.next = 1;
    for (const [x, y, w, h] of [
      [2, 6.1, 4.4, 0.2],
      [-0.1, 3, 0.2, 6],
      [4.1, 3, 0.2, 6],
    ]) {
      this.world
        .createBody({
          id: this.id++,
          x,
          y,
          type: gearbox.bodyTypes.FIXED_OBJECT,
        })
        .createFixture({ shape: gearbox.shapes.BOX, width: w, height: h });
    }
    if (starter)
      for (const [x, y, k] of [
        [0.46, 5.56, 4],
        [1.22, 5.68, 2],
        [2.04, 5.48, 5],
        [2.96, 5.63, 3],
        [3.68, 5.76, 1],
        [0.99, 4.91, 0],
      ])
        this.spawn(x, y, k);
  }
  spawn(x, y, k) {
    const f = fruit[k],
      id = this.id++,
      body = this.world.createBody({ id, x, y, mass: f.mass });
    body.createFixture({
      shape: gearbox.shapes.CIRCLE,
      radius: f.radius,
      restitution: 0.14,
      sFriction: 0.48,
      kFriction: 0.32,
    });
    body.wantsEvents = true;
    this.items.set(id, { body, k, age: 0, danger: 0 });
    return body;
  }
  clamp(x) {
    const r = fruit[this.current].radius + 0.01;
    return Math.max(r, Math.min(width - r, x));
  }
  canDrop(x) {
    const r = fruit[this.current].radius;
    for (const { body, k } of this.items.values()) {
      if (
        Math.hypot(body.x - this.clamp(x), body.y - 0.43) <
        fruit[k].radius + r
      )
        return false;
    }
    return true;
  }
  drop(x) {
    if (this.over || this.cooldown > 0 || !this.canDrop(x)) return false;
    this.spawn(this.clamp(x), 0.43, this.current);
    this.current = this.next;
    this.next = this.roll();
    this.cooldown = 0.45;
    return true;
  }
  tick() {
    const events = [];
    if (this.over) return events;
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.chainTime = Math.max(0, this.chainTime - dt);
    this.world.step(dt);
    // Resolve contacts only after the WASM step. Consumed IDs cannot merge twice.
    for (const [a, b] of this.contacts) {
      const A = this.items.get(a),
        B = this.items.get(b);
      if (!A || !B || A.k !== B.k || A.k === fruit.length - 1) continue;
      const k = A.k + 1,
        r = fruit[k].radius,
        x = Math.max(r, Math.min(width - r, (A.body.x + B.body.x) / 2)),
        y = Math.min(floor - r, (A.body.y + B.body.y) / 2);
      for (const id of [a, b]) {
        this.world.removeObject(id);
        this.items.delete(id);
      }
      this.spawn(x, y, k);
      this.chain = this.chainTime > 0 ? this.chain + 1 : 1;
      this.chainTime = 1.25;
      const points = fruit[k].score * this.chain;
      this.score += points;
      events.push({ x, y, k, points, chain: this.chain });
    }
    this.contacts.length = 0;
    this.warning = 0;
    for (const item of this.items.values()) {
      item.age += dt;
      item.danger =
        item.age > 0.85 && item.body.y - fruit[item.k].radius < limit
          ? item.danger + dt
          : 0;
      this.warning = Math.max(this.warning, item.danger);
      if (item.danger >= 2 || item.body.y > floor + 2) this.over = true;
    }
    return events;
  }
}
