// Shared by the standalone motion study and the Spool page. Each resting state
// is a native SwiftUI render, including the caption, Stories and Messages.
const filters = ["Explore", "Reels", "comments"];
const before = "original";
const bits = (id) => (id === before ? "000" : id);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const imagePath = (id) => "assets/focus/" + id + ".webp";

function description(id) {
  const hidden = filters.filter((_, i) => bits(id)[i] === "1");
  return (
    (id === before ? "Original Instagram." : "Instagram inside Spool.") +
    (hidden.length ? " Hidden: " + hidden.join(", ") + "." : " Explore, Reels and comments visible.") +
    " Stories and messages available."
  );
}

export function mountFocus(root, source = imagePath) {
  root.innerHTML = `
    <div class="focus-copy">
      <h2 id="focus-title">Instagram in Spool</h2>
      <p>See what changes when you hide Explore, Reels and comments. Your DMs and Stories stay.</p>
    </div>
    <div class="focus-compare" role="group" aria-label="Compare Instagram">
      <label><input type="radio" name="ig-view" value="original" checked><span>Original</span></label>
      <label><input type="radio" name="ig-view" value="spool"><span>With Spool</span></label>
    </div>
    <div class="focus-options" role="group" aria-label="Instagram filters">
      ${filters.map((name, i) => `<label><input type="checkbox" role="switch" value="${i}"><i aria-hidden="true"></i><span>Hide ${name}</span></label>`).join("")}
    </div>
    <div class="focus-stage">
      <div class="focus-device" role="img" aria-label="Sample Instagram post from slow.weekends in Point Reyes, California">
        <img class="focus-still" alt="" width="780" height="1632" />
        <div class="focus-layers" aria-hidden="true"></div>
      </div>
    </div>
    <p class="focus-note">Sample feed from Spool’s onboarding. Hiding comments is optional.</p>
    <span class="focus-status" role="status"></span>`;
  const device = root.querySelector(".focus-device");
  const picture = root.querySelector(".focus-still");
  const layers = root.querySelector(".focus-layers");
  const status = root.querySelector(".focus-status");
  const radios = [...root.querySelectorAll('input[type="radio"]')];
  const switches = [...root.querySelectorAll('input[role="switch"]')];
  let selected = before;
  let drawn = before;
  let ticket = 0;
  picture.src = source(before);
  device.dataset.view = before;
  status.textContent = description(before);
  const clear = () => layers.replaceChildren();
  function controls(id) {
    radios[Number(id !== before)].checked = true;
    switches.forEach((input, i) => (input.checked = bits(id)[i] === "1"));
  }
  controls(before);
  async function change(e) {
    const input = e.target;
    if (input.type === "radio") selected = input.value === before ? before : "111";
    else if (input.type === "checkbox") selected = switches.map((s) => Number(s.checked)).join("");
    else return;
    controls(selected);
    const current = ++ticket;
    clear();
    const target = new Image();
    target.src = source(selected);
    try {
      await target.decode();
    } catch {
      if (current !== ticket) return;
      selected = drawn;
      controls(drawn);
      status.textContent = "This view couldn’t load. Try again.";
      return;
    }
    if (current !== ticket) return;
    const previous = drawn;
    drawn = selected;
    picture.src = target.src;
    device.dataset.view = drawn;
    status.textContent = description(drawn);
    if (previous !== drawn && !reduced.matches && layers.animate) {
      animateChanges(layers, source, previous, drawn);
    }
  }
  root.addEventListener("change", change);
  reduced.addEventListener("change", clear);
  return () => {
    ticket++;
    clear();
    root.removeEventListener("change", change);
    reduced.removeEventListener("change", clear);
  };
}

// Coordinates in the 1040 x 2176 SwiftUI export. Animate only the rows that
// changed. Everything resolves to the exact native frame even after quick edits.
function animateChanges(layers, source, from, to) {
  const x = (n) => (n / 1040) * 100 + "%";
  const y = (n) => (n / 2176) * 100 + "%";
  const ease = "cubic-bezier(.2,.72,.2,1)";
  const inset = (left, top, right, bottom) =>
    `inset(${y(top)} ${x(1040 - right)} ${y(2176 - bottom)} ${x(left)})`;
  const layer = (parent, clip, id) => {
    const el = document.createElement("div");
    el.style.clipPath = clip;
    if (id) el.style.backgroundImage = 'url("' + source(id) + '")';
    parent.append(el);
    return el;
  };
  const runs = [];
  function move(el, frames, duration, delay = 0) {
    const run = el.animate(frames, { duration, delay, easing: ease, fill: "both" });
    runs.push(run.finished.catch(() => {}));
  }
  const entering = from === before;
  if (entering || to === before) {
    // The title and Stories translate together. Reflow the sample's vector
    // landscape using the same normalized points as trailArtwork(in:). This
    // keeps a single sharp header and round sun throughout the height change.
    const area = layer(layers, inset(25, 108, 1015, 1668), entering ? to : from);
    const slide = (a, b) => (entering ? [a, b] : [b, a]);
    const banner = layer(area, inset(24, 108, 1016, 284), entering ? to : from);
    move(
      banner,
      slide({ transform: "translateY(-" + y(176) + ")" }, { transform: "translateY(0)" }),
      310,
    );
    const feed = layer(area, inset(24, 108, 1016, 683), before);
    move(feed, slide({ transform: "translateY(0)" }, { transform: "translateY(" + y(176) + ")" }), 310);
    const scene = document.createElement("span");
    scene.className = "focus-trail";
    scene.innerHTML = `<svg viewBox="0 0 100 100" width="100%" height="100%" preserveAspectRatio="none" aria-hidden="true">
      <path fill="#4f756b" d="M0 100V58L30 29 61 55 100 34V100Z"/>
      <path fill="#335747" d="M0 100V75L28 47 53 69 80 49 100 64V100Z"/>
      <path stroke="#e8cc9e" stroke-width="5" fill="none" d="M50 100C35 82 73 70 60 56"/>
    </svg>`;
    area.append(scene);
    move(scene, slide({ top: y(681) }, { top: y(857) }), 310);
  }
  const initial = bits(from),
    final = bits(to);
  function reflow(parent, oldCenters, newCenters, top, bottom, delay) {
    oldCenters.forEach((start, i) => {
      const end = newCenters[i];
      if (!start && !end) return;
      const cx = start || end;
      const icon = layer(parent, inset(cx - 50, top, cx + 50, bottom), start ? from : to);
      icon.style.transformOrigin = x(cx) + " " + y((top + bottom) / 2);
      if (start && end) {
        move(
          icon,
          [{ transform: "translateX(0)" }, { transform: "translateX(" + x(end - start) + ")" }],
          265,
          delay + 60,
        );
      } else {
        const hide = [
          { opacity: 1, transform: "scale(1)" },
          { opacity: 0, transform: "scale(.58)" },
        ];
        move(icon, start ? hide : hide.reverse(), 165, delay + (start ? 0 : 135));
      }
    });
  }
  const nav = {
    "00": [149, 335, 520, 704, 891],
    10: [172, 0, 404, 634, 868],
    "01": [172, 404, 0, 634, 868],
    11: [210, 0, 0, 518, 829],
  };
  if (initial.slice(0, 2) !== final.slice(0, 2)) {
    const row = layer(layers, inset(85, 1980, 950, 2118));
    reflow(row, nav[initial.slice(0, 2)], nav[final.slice(0, 2)], 1980, 2118, entering ? 175 : 0);
  }
  if (initial[2] !== final[2]) {
    const actions = layer(layers, inset(175, 1672, 485, 1790));
    const centers = (s) => (s[2] === "1" ? [0, 241] : [245, 382]);
    reflow(actions, centers(initial), centers(final), 1672, 1790, 0);
    const comments = layer(layers, inset(33, 1908, 1005, 1965), from);
    move(comments, [{ opacity: 1 }, { opacity: 0 }], 185);
  }
  const active = layers.firstChild;
  Promise.all(runs).then(() => {
    if (layers.firstChild === active) layers.replaceChildren();
  });
}

const section = document.querySelector("[data-instagram]");
if (section) mountFocus(section);
