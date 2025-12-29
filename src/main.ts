import { adjectives } from "./adjectives";
import { nouns } from "./nouns";
import "./style.css";

function splitWords(words: string): string[] {
  return words
    .split("\n")
    .map((word) => word.trim())
    .filter((word) => !!word);
}

function generateSeed() {
  return (Math.random() * 2 ** 32) >>> 0;
}

let seed = generateSeed();
let turnA = 0;
let turnB = 0;

function setHash() {
  window.location.hash = `${seed}-${turnA}-${turnB}`;
}

if (window.location.hash) {
  const components = window.location.hash.replace(/^#/, "").split("-");

  if (components[0]) {
    seed = parseInt(components[0]);
  }
  if (components[1]) {
    turnA = parseInt(components[1]);
  }
  if (components[2]) {
    turnB = parseInt(components[2]);
  }
} else {
  setHash();
}

// From https://stackoverflow.com/questions/521295/seeding-the-random-number-generator-in-javascript
function mulberry32(a: number) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let random = mulberry32(seed);

function shuffle<T>(arr: T[]): T[] {
  arr = [...arr];
  var i = arr.length,
    j,
    temp;
  while (--i > 0) {
    j = Math.floor(random() * (i + 1));
    temp = arr[j];
    arr[j] = arr[i];
    arr[i] = temp;
  }
  return arr;
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(), ms);
  });
}

const wordsA = shuffle(splitWords(adjectives));
const wordsB = shuffle(splitWords(nouns));

const cardA = document.getElementById("card-a")!;
const cardB = document.getElementById("card-b")!;

const a = document.getElementById("word-a")!;
const b = document.getElementById("word-b")!;

const drawButton = document.getElementById("draw")!;

const baseDuration = 0.5;
const plusOrMinus = 0.1;
const maxDuration = baseDuration + plusOrMinus;

function randomizeAnimations() {
  document.querySelectorAll(".card-inner").forEach((el) => {
    const duration = baseDuration + plusOrMinus * 2 * (Math.random() - 0.5);

    (el as HTMLElement).style.transition = `transform ${duration}s`;
  });
}

async function flipHide(cards: HTMLElement[]) {
  randomizeAnimations();

  let needWait = false;

  for (let el of cards) {
    if (el.classList.contains("revealed")) {
      el.classList.remove("revealed");
      needWait = true;
    }
  }

  if (needWait) {
    await sleep(maxDuration * 1000);
  }
}

async function flipReveal(cards: HTMLElement[]) {
  randomizeAnimations();

  let needWait = false;

  for (let el of cards) {
    if (!el.classList.contains("revealed")) {
      el.classList.add("revealed");
      needWait = true;
    }
  }

  if (needWait) {
    await sleep(maxDuration * 1000);
  }
}

// Note that when reaching the end of the deck we seamlessly
// wrap around -- maybe better to shuffle when this happens?

async function drawA() {
  await flipHide([cardA]);

  a.innerText = wordsA[turnA];
  turnA = (turnA + 1) % wordsA.length;
  setHash();

  await flipReveal([cardA]);
}

async function drawB() {
  await flipHide([cardB]);

  b.innerText = wordsB[turnB];
  turnB = (turnB + 1) % wordsB.length;
  setHash();

  await flipReveal([cardB]);
}

async function drawCards() {
  await Promise.all([drawA(), drawB()]);
}

let drawing = false;

document.querySelectorAll("[data-refresh]").forEach((el) => {
  el.addEventListener("click", async () => {
    if (drawing) return;
    drawing = true;

    const card = (el as HTMLElement).dataset["refresh"];

    if (card === "a") await drawA();
    if (card === "b") await drawB();

    drawing = false;
  });
});

drawButton.addEventListener("click", async () => {
  if (drawing) return;

  drawing = true;
  await drawCards();
  drawing = false;
});

document.getElementById("reset")?.addEventListener("click", () => {
  window.location.hash = "";
  window.location.reload();
});
