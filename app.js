const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  try { tg.setHeaderColor("#101217"); tg.setBackgroundColor("#101217"); } catch (_) {}
}

const heroes = [
  {
    id: "templar",
    name: "Templar Assassin",
    subtitle: "ARCANA · MELD",
    image: "media/templar_game.gif",
    phrase: "Я спрятался в мелды, но не смог спрятаться от мыслей о тебе",
    icon: "✧"
  },
  {
    id: "tinker",
    name: "Tinker",
    subtitle: "LASER · REARM",
    image: "media/tinker_game.gif",
    phrase: "Я ослепляю врагов лазерами, а ты ослепила меня своей красотой",
    icon: "⚙"
  },
  {
    id: "naga",
    name: "Naga Siren",
    subtitle: "SONG · OCEAN",
    image: "media/naga_game.gif",
    phrase: "Вокруг было много девушек, но лишь одна из них была настоящей",
    icon: "♆"
  }
];

const gallery = document.getElementById("gallery");
const modal = document.getElementById("hero-modal");
const modalGif = document.getElementById("modal-gif");
const placeholder = document.getElementById("media-placeholder");
let activeHero = null;
let soundEnabled = false;
let audioContext = null;
let filter = "all";

function getFavorites() {
  try { return JSON.parse(localStorage.getItem("dota2_favorites") || "[]"); }
  catch (_) { return []; }
}
function saveFavorites(items) {
  localStorage.setItem("dota2_favorites", JSON.stringify(items));
  updateFavoriteCount();
}
function isFavorite(id) { return getFavorites().includes(id); }
function updateFavoriteCount() {
  document.getElementById("favorite-count").textContent = getFavorites().length;
}
function toggleFavorite(id) {
  const favorites = getFavorites();
  const next = favorites.includes(id) ? favorites.filter(x => x !== id) : [...favorites, id];
  saveFavorites(next);
  renderGallery();
  if (activeHero?.id === id) updateFavoriteButton();
}
function updateFavoriteButton() {
  const button = document.getElementById("modal-favorite");
  if (!activeHero) return;
  button.textContent = isFavorite(activeHero.id) ? "★ В избранном" : "☆ В избранное";
}
function makeCard(hero) {
  const card = document.createElement("article");
  card.className = "hero-card";
  const art = document.createElement("div");
  art.className = "card-art";
  const img = document.createElement("img");
  img.src = hero.image;
  img.alt = hero.name;
  img.loading = "lazy";
  img.onerror = () => {
    img.remove();
    const fallback = document.createElement("div");
    fallback.className = "art-fallback";
    fallback.textContent = hero.icon;
    art.prepend(fallback);
  };
  art.appendChild(img);
  const shade = document.createElement("div");
  shade.className = "card-shade";
  art.appendChild(shade);

  const star = document.createElement("button");
  star.className = "favorite-star" + (isFavorite(hero.id) ? " is-favorite" : "");
  star.textContent = isFavorite(hero.id) ? "★" : "☆";
  star.setAttribute("aria-label", "Добавить в избранное");
  star.addEventListener("click", event => {
    event.stopPropagation();
    toggleFavorite(hero.id);
  });

  const info = document.createElement("div");
  info.className = "card-info";
  const title = document.createElement("h3");
  title.className = "card-title";
  title.textContent = hero.name;
  const subtitle = document.createElement("div");
  subtitle.className = "card-subtitle";
  subtitle.textContent = hero.subtitle;
  const phrase = document.createElement("p");
  phrase.className = "card-phrase";
  phrase.textContent = hero.phrase;

  info.append(title, subtitle, phrase);
  card.append(art, star, info);
  card.addEventListener("click", () => openHero(hero));
  return card;
}
function renderGallery() {
  gallery.replaceChildren();
  const list = filter === "favorites" ? heroes.filter(h => isFavorite(h.id)) : heroes;
  if (!list.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "Пока нет избранных героев. Нажми ☆ на карточке, чтобы сохранить её.";
    gallery.appendChild(empty);
  } else {
    list.forEach(hero => gallery.appendChild(makeCard(hero)));
  }
  updateFavoriteCount();
}
function openHero(hero) {
  activeHero = hero;
  document.getElementById("modal-title").textContent = hero.name;
  document.getElementById("modal-subtitle").textContent = hero.subtitle;
  document.getElementById("modal-phrase").textContent = hero.phrase;
  modalGif.src = hero.image;
  modalGif.classList.remove("hidden");
  placeholder.classList.add("hidden");
  modalGif.onerror = () => {
    modalGif.classList.add("hidden");
    placeholder.classList.remove("hidden");
  };
  updateFavoriteButton();
  modal.classList.remove("hidden");
  if (tg?.HapticFeedback) tg.HapticFeedback.impactOccurred("light");
}
function closeModal() {
  modal.classList.add("hidden");
  modalGif.removeAttribute("src");
  activeHero = null;
  stopSound();
}
document.getElementById("close-modal").addEventListener("click", closeModal);
modal.addEventListener("click", event => {
  if (event.target.dataset.close) closeModal();
});
document.getElementById("modal-favorite").addEventListener("click", () => {
  if (activeHero) toggleFavorite(activeHero.id);
});

function playSound() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  audioContext = audioContext || new AudioCtx();
  if (audioContext.state === "suspended") audioContext.resume();
  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(660, now);
  oscillator.frequency.exponentialRampToValueAtTime(990, now + 0.12);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.36);
}
function stopSound() { soundEnabled = false; updateSoundButton(); }
function updateSoundButton() {
  document.getElementById("sound-button").textContent = soundEnabled ? "♫ Звук: вкл." : "♫ Звук: выкл.";
}
document.getElementById("sound-button").addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  updateSoundButton();
  if (soundEnabled) playSound();
});
document.querySelectorAll(".tab").forEach(button => {
  button.addEventListener("click", () => {
    filter = button.dataset.filter;
    document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b === button));
    renderGallery();
  });
});
renderGallery();
