import {
  Application,
  Container,
  Graphics,
  Sprite,
  Texture,
  Text,
} from "pixi.js";
import { fruit, limit } from "./game";
import { illustrate } from "./art.ts";
export const images = fruit.map((f) => illustrate(f.name));
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
export async function createView() {
  const app = new Application();
  await app.init({
    width: 400,
    height: 600,
    resolution: 2,
    backgroundAlpha: 0,
    autoStart: false,
    preference: "webgl",
  });
  const textures = images.map((c) => Texture.from(c));
  const lines = new Graphics(),
    pile = new Container(),
    effects = new Container();
  const sprites = new Map(),
    bursts = [];
  function sprite(k) {
    const s = new Sprite(textures[k]);
    s.anchor.set(0.5);
    s.width = s.height = 256 * fruit[k].radius;
    return s;
  }
  const ghost = sprite(0);
  app.stage.addChild(lines, pile, ghost, effects);
  function burst({ x, y, k, points, chain }) {
    const group = new Container();
    group.position.set(x * 100, y * 100);
    effects.addChild(group);
    const spark = new Graphics();
    group.addChild(spark);
    const label = new Text({
      text:
        k === 10
          ? "Watermelon! +" + points
          : "+" + points + (chain > 1 ? "   ×" + chain + " chain" : ""),
      style: {
        fontFamily: "Fredoka",
        fontWeight: "700",
        fontSize: 28,
        fill: "#fff7c8",
        stroke: { color: "#813e20", width: 5 },
      },
    });
    label.anchor.set(0.5);
    label.x = Math.max(
      -x * 100 + label.width / 2 + 5,
      Math.min(395 - x * 100 - label.width / 2, 0),
    );
    group.addChild(label);
    bursts.push({ group, spark, label, k, t: 0 });
  }
  function render(game, aim, dt) {
    lines.clear();
    const color = game.warning ? 0xed3434 : 0xc49062;
    for (let i = 0; i < 400; i += 16)
      lines.moveTo(i, limit * 100).lineTo(i + 9, limit * 100);
    lines.stroke({ color, width: game.warning ? 4 : 2 });
    if (game.warning) lines.rect(0, 0, (400 * game.warning) / 2, 5).fill(color);
    const r = fruit[game.current].radius * 100;
    ghost.texture = textures[game.current];
    ghost.width = ghost.height = r * 2.56;
    ghost.position.set(game.clamp(aim) * 100, 43);
    ghost.alpha = game.cooldown > 0 ? 0.42 : 1;
    ghost.tint = game.canDrop(aim) ? 0xffffff : 0xf87979;
    let landing = 600 - r;
    for (const [id, { body, k, age }] of game.items) {
      let s = sprites.get(id);
      if (!s) {
        s = sprite(k);
        sprites.set(id, s);
        pile.addChild(s);
      }
      s.position.set(body.x * 100, body.y * 100);
      s.rotation = body.r;
      const pop =
        reduced || age > 0.32
          ? 1
          : 1 + 0.14 * Math.sin(age * 19.63) * (1 - age / 0.32);
      s.width = s.height = 256 * fruit[k].radius * pop;
      const dx = ghost.x - s.x,
        sum = r + fruit[k].radius * 100;
      if (Math.abs(dx) < sum)
        landing = Math.min(landing, s.y - Math.sqrt(sum * sum - dx * dx));
    }
    for (const [id, s] of sprites)
      if (!game.items.has(id)) {
        sprites.delete(id);
        s.destroy();
      }
    for (let y = ghost.y + r + 10; y < landing - r; y += 12)
      lines.circle(ghost.x, y, 1.9).fill({ color: 0x96663b, alpha: 0.47 });
    if (landing > ghost.y + r)
      lines
        .circle(ghost.x, landing, r)
        .stroke({ color: 0xa97440, width: 2, alpha: 0.45 });
    for (const b of [...bursts]) {
      b.t += dt;
      if (b.t >= 0.94) {
        b.group.destroy({ children: true });
        bursts.splice(bursts.indexOf(b), 1);
        continue;
      }
      b.group.alpha = Math.min(1, (0.94 - b.t) * 3);
      b.label.y = -28 - (reduced ? 0 : b.t * 50);
      if (!reduced) {
        b.spark.clear();
        const t = Math.min(1, b.t * 1.6),
          d = 18 + 78 * (1 - (1 - t) ** 2);
        b.spark
          .circle(0, 0, d)
          .stroke({ width: 4 * (1 - t) + 0.01, color: 0xffc54c, alpha: 1 - t });
        for (let i = 0; i < 18; i++) {
          const a = i * 2.4,
            l = d * (0.64 + (i % 5) * 0.11);
          b.spark
            .star(
              Math.cos(a) * l,
              Math.sin(a) * l + 50 * t * t,
              4,
              (1 - t) * (5 + (i % 7)),
            )
            .fill([0xffac18, 0xfffdf3, fruit[b.k].color, 0x93ca42][i % 4]);
        }
      }
    }
    app.render();
  }
  return {
    canvas: app.canvas,
    render,
    burst,
    clear() {
      for (const b of bursts) b.group.destroy({ children: true });
      bursts.length = 0;
      for (const s of sprites.values()) s.destroy();
      sprites.clear();
    },
  };
}
