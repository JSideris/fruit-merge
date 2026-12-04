import "./style.css";
import { dot } from "dothtml";
import gearbox from "gearbox2d";
import wasm from "gearbox2d/dist/wasm/gearbox-module-st.wasm?url";
import { Game, fruit, dt } from "./game";
import { createView, images } from "./view";
import * as audio from "./audio";
const $ = (id) => document.getElementById(id);
const read = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const store = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {}
};
const icon = (path) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + path + '"/></svg>';
const sound = (muted) =>
  icon(
    "M3 9h4l5-4v14l-5-4H3Z " +
      (muted ? "M16 9l6 6m0-6-6 6" : "M16 9q3 3 0 6m3-9q6 6 0 12"),
  );
async function main() {
  const [view] = await Promise.all([
    createView(),
    gearbox.init({
      mode: "st",
      locateFile: () => new URL(wasm, import.meta.url).href,
    }),
  ]);
  const game = new Game(),
    urls = images.map((c) => c.toDataURL());
  let best = Number(read("fruit.best")) || 0,
    muted = read("fruit.muted") === "true",
    aim = 2,
    played = false;
  const root = document.querySelector("main");
  root.replaceChildren();
  dot(root)
    .html(`<aside><h1>Fruit <span>Merge</span></h1><section class="panel" id="scores"><div><label for="score">Score</label><output id="score"></output></div><div class="best"><label for="best">Best</label><output id="best"></output></div></section>
 <nav><button id="audio" aria-label="Sound"></button><button id="help" aria-label="How to play" title="How to play">${icon("M8 8a4 4 0 1 1 6 3.5q-2 1-2 3M12 19v.1")}</button><button id="pause" aria-label="Pause" title="Pause (Esc)">${icon("M9 5v14M15 5v14")}</button></nav></aside>
 <section id="board" aria-label="Fruit basket"><div id="hint">Drop a fruit!<small>Match two to grow a bigger one</small></div></section>
 <aside><section class="panel" id="upcoming"><h2>Next</h2><img id="next"><div id="nextName"></div></section><section class="panel" id="growth"><h2>Fruit ladder</h2><div id="ladder"></div></section><footer>Made with <a href="https://gearbox2d.com">Gearbox2D</a></footer></aside><dialog aria-labelledby="title"><h2 id="title"></h2><div id="message"></div><button id="continue">Resume</button><button id="restart">New game</button></dialog>`);
  const canvas = view.canvas;
  canvas.tabIndex = 0;
  canvas.setAttribute(
    "aria-label",
    "Aim with arrows and drop with space, or drag and release. Escape pauses.",
  );
  $("board").append(canvas);
  function ladder(id) {
    for (const [k, f] of fruit.entries()) {
      const img = new Image();
      img.src = urls[k];
      img.alt = f.name;
      img.title = k + 1 + ". " + f.name;
      $(id).append(img);
    }
  }
  ladder("ladder");
  const dialog = root.querySelector("dialog");
  function update() {
    if (game.score > best) {
      best = game.score;
      store("fruit.best", best);
    }
    $("score").value = game.score;
    $("best").value = best;
    $("next").src = urls[game.next];
    $("next").alt = $("nextName").textContent = fruit[game.next].name;
    $("hint").hidden = played;
    $("audio").innerHTML = sound(muted);
    $("audio").title = muted ? "Turn sound on" : "Turn sound off";
    $("audio").setAttribute("aria-pressed", String(!muted));
  }
  function unlock() {
    if (!muted)
      audio
        .unlock()
        .then(() => audio.mute(muted))
        .catch(console.warn);
  }
  $("audio").onclick = () => {
    muted = !muted;
    store("fruit.muted", muted);
    audio.mute(muted);
    unlock();
    update();
  };
  function modal(mode) {
    const help = mode === "help",
      end = mode === "end";
    $("title").textContent = help
      ? "How to play"
      : end
        ? "Basket full!"
        : "Paused";
    $("message").innerHTML = help
      ? '<ol><li>Drag and release to drop, or use the arrow keys and Space.</li><li>Match two of the same fruit to grow the next one. Reach a watermelon!</li><li>Merge again within 1.25 seconds for a score multiplier.</li><li>Keep fruit below the dashed line. Two seconds in the red ends the game.</li></ol><div id="guide"></div>'
      : "<p>Score " + game.score + " · Best " + best + "</p>";
    if (help) ladder("guide");
    $("continue").hidden = end;
    $("continue").textContent = help ? "Got it" : "Resume";
    $("restart").hidden = help;
    $("restart").textContent = end ? "Play again" : "New game";
    dialog.showModal();
  }
  $("help").onclick = () => modal("help");
  $("pause").onclick = () => modal("pause");
  dialog.oncancel = (e) => {
    if (game.over) e.preventDefault();
  };
  $("continue").onclick = () => dialog.close();
  $("restart").onclick = () => {
    game.reset();
    view.clear();
    played = false;
    aim = 2;
    update();
    dialog.close();
  };
  dialog.onclose = () => canvas.focus({ preventScroll: true });
  function drop() {
    if (!dialog.open && game.drop(aim)) {
      played = true;
      if (!muted) audio.play("drop");
      update();
    }
  }
  function move(e) {
    const box = canvas.getBoundingClientRect();
    aim = Math.max(0, Math.min(4, ((e.clientX - box.left) * 4) / box.width));
  }
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    unlock();
    canvas.setPointerCapture(e.pointerId);
    move(e);
  };
  canvas.onpointermove = (e) => {
    if (e.isPrimary) move(e);
  };
  canvas.onpointerup = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) {
      move(e);
      drop();
    }
  };
  window.onkeydown = (e) => {
    if (dialog.open) return;
    if (e.key === "Escape") {
      e.preventDefault();
      modal("pause");
      return;
    }
    if (e.target.closest("button,a") && [" ", "Enter"].includes(e.key)) return;
    if (["ArrowLeft", "ArrowRight", " ", "Enter"].includes(e.key)) {
      e.preventDefault();
      canvas.focus({ preventScroll: true });
      unlock();
      if (e.key.startsWith("Arrow"))
        aim = game.clamp(aim + (e.key === "ArrowLeft" ? -0.12 : 0.12));
      else if (!e.repeat) drop();
    }
  };
  document.onvisibilitychange = () => {
    if (document.hidden && played && !dialog.open) modal("pause");
  };
  update();
  let last = performance.now(),
    acc = 0;
  function frame(time) {
    const elapsed = Math.max(0, Math.min(0.1, (time - last) / 1000));
    last = time;
    if (!dialog.open) {
      acc += elapsed;
      while (acc >= dt && !game.over) {
        for (const event of game.tick()) {
          view.burst(event);
          if (!muted) audio.play("merge", event.k, event.chain);
          update();
        }
        acc -= dt;
        if (game.over) {
          if (!muted) audio.play("end");
          modal("end");
          acc = 0;
        }
      }
      view.render(game, aim, elapsed);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
main().catch((error) => {
  console.error(error);
  document.querySelector("main").textContent =
    "Could not load the orchard. Reload in a browser with WebGL and WebAssembly enabled.";
});
