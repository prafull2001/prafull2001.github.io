"use strict";
const $ = (id) => document.getElementById(id);
function focusIn(parent) {
  const first = parent.querySelector("button");
  if (first) first.focus({ preventScroll: true });
}
if ($("quiz-body")) {
  const body = $("quiz-body");
  let answers = [];
  const choices = ["A picnic in the park", "A movie night at home"];
  function quizRender() {
    const count = answers.length;
    $("quiz-progress").textContent = count + " of 2 answered";
    $("person-a").classList.toggle("done", count >= 1);
    $("person-b").classList.toggle("done", count >= 2);
    if (count < 2) {
      body.innerHTML =
        '<p id="quiz-instruction">' +
        (count === 0
          ? "Alex, pick one. Sam won’t see it yet."
          : "Sam, your turn. Alex’s answer is still hidden.") +
        "</p>" +
        choices.map((c) => '<button data-choice="' + c + '">' + c + "</button>").join("");
    } else {
      body.innerHTML =
        '<div class="quiz-results"><strong>' +
        (answers[0] === answers[1] ? "You matched!" : "You picked different plans.") +
        "</strong><span>Alex: " +
        answers[0] +
        "</span><span>Sam: " +
        answers[1] +
        '</span></div><button data-reset="true">Play again</button>';
    }
    body.classList.remove("screen-pop");
    requestAnimationFrame(() => body.classList.add("screen-pop"));
    focusIn(body);
  }
  body.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.reset) {
      answers = [];
      quizRender();
    } else if (b.dataset.choice && answers.length < 2) {
      answers.push(b.dataset.choice);
      quizRender();
    }
  });
}
