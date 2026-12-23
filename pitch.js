// Native link for alternate clicks and no-script visits. No frame before a click.
const cover = document.querySelector(".pitch-cover");
const player = document.querySelector(".pitch-player");
if (cover && player?.showModal) {
  const stage = player.querySelector(".pitch-stage");
  const status = stage.querySelector("p");
  const origin = "https://player.vimeo.com";
  cover.addEventListener("click", (event) => {
    if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const frame = document.createElement("iframe");
    frame.title = "MatchMeds at the 2019 Diamond Challenge";
    frame.allow = "autoplay; fullscreen; picture-in-picture";
    frame.referrerPolicy = "no-referrer";
    frame.src = origin + "/video/344841700?dnt=1&autoplay=1&playsinline=1";
    status.textContent = "Loading the pitch…";

    // Vimeo can serve a verification page instead of an embeddable player.
    // Only show the frame once Vimeo confirms readiness. Never retry in the background.
    const timeout = setTimeout(unavailable, 6500);
    function finish() {
      clearTimeout(timeout);
      window.removeEventListener("message", onMessage);
    }
    function unavailable() {
      finish();
      frame.remove();
      status.textContent = "This video can’t play here.";
    }
    function onMessage(event) {
      if (event.origin !== origin || event.source !== frame.contentWindow) return;
      let data = event.data;
      if (typeof data === "string") {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (data?.event === "error" && data.data?.method === "ready") return unavailable();
      if (data?.event !== "ready" && data?.method !== "ping") return;
      finish();
      status.textContent = "";
      frame.dataset.ready = "";
    }
    player.addEventListener(
      "close",
      () => {
        finish();
        frame.remove();
        cover.focus({ preventScroll: true });
      },
      { once: true },
    );
    window.addEventListener("message", onMessage);
    frame.addEventListener("load", () => frame.contentWindow?.postMessage({ method: "ping" }, origin), {
      once: true,
    });
    stage.append(frame);
    player.showModal();
  });
  player.addEventListener("click", (event) => {
    if (event.target === player) player.close();
  });
}
