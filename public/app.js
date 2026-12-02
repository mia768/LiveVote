import { firebaseConfig, poll } from "./config.js";

const form = document.querySelector("#vote-form");
const fieldset = document.querySelector("#options");
const submit = document.querySelector("#submit");
const message = document.querySelector("#message");
const total = document.querySelector("#total");
const chart = document.querySelector("#chart");
const connection = document.querySelector("#connection");
const entries = Object.entries(poll.options);
const inputs = new Map();
const rows = new Map();
const number = new Intl.NumberFormat("ru-RU");
const percent = new Intl.NumberFormat("ru-RU", { style: "percent", maximumFractionDigits: 1 });
const demo = Object.keys(firebaseConfig).length === 0;
let connected = false;
let loaded = false;
let sending = false;
let ownVote;
let saveVote;

document.querySelector("#question").textContent = poll.question;
for (const [id, label] of entries) {
  const option = document.createElement("label");
  option.className = "option";
  const input = document.createElement("input");
  input.type = "radio";
  input.name = "choice";
  input.value = id;
  option.append(input, label);
  fieldset.append(option);
  inputs.set(id, input);

  const row = document.createElement("li");
  row.innerHTML = '<div class="chart-label"><span></span><strong>—</strong></div><div class="track" aria-hidden="true"><div class="bar"></div></div>';
  row.querySelector("span").textContent = label;
  chart.append(row);
  rows.set(id, row);
}

function updateForm() {
  fieldset.disabled = !connected || !loaded || sending || Boolean(ownVote);
  submit.disabled = fieldset.disabled || !form.elements.choice.value;
}

function setConnection(online) {
  connected = online;
  connection.dataset.live = String(online && !demo);
  connection.lastElementChild.textContent = demo ? "Деморежим" : online ? "В прямом эфире" : "Нет связи";
  updateForm();
}

function showVotes(votes, uid) {
  const counts = new Map(entries.map(([id]) => [id, 0]));
  let sum = 0;
  for (const choice of Object.values(votes)) {
    if (!counts.has(choice)) continue;
    counts.set(choice, counts.get(choice) + 1);
    sum++;
  }
  for (const [id, row] of rows) {
    const fraction = sum ? counts.get(id) / sum : 0;
    row.querySelector("strong").textContent = percent.format(fraction);
    row.querySelector(".bar").style.width = fraction * 100 + "%";
  }
  total.textContent = number.format(sum);
  loaded = true;
  ownVote = Object.hasOwn(votes, uid) ? votes[uid] : undefined;
  if (inputs.has(ownVote)) inputs.get(ownVote).checked = true;
  if (!sending) {
    message.textContent = ownVote ? "Ваш голос учтён." : demo ? "Голоса деморежима хранятся в этом браузере." : "Можно проголосовать один раз.";
  }
  updateForm();
}

form.addEventListener("change", updateForm);
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submit.disabled) return;
  const choice = form.elements.choice.value;
  sending = true;
  message.textContent = "Отправляем голос…";
  updateForm();
  try {
    ownVote = await saveVote(choice);
    inputs.get(ownVote).checked = true;
    message.textContent = "Ваш голос учтён.";
  } catch (error) {
    console.error(error);
    message.textContent = ownVote ? "Ваш голос уже учтён." : "Не удалось отправить голос. Попробуйте ещё раз.";
  } finally {
    sending = false;
    updateForm();
  }
});

function startDemo() {
  const key = "livevote:demo:" + poll.id;
  const refresh = () => showVotes(JSON.parse(localStorage.getItem(key) ?? "{}"), "demo");
  saveVote = async (choice) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ demo: choice }));
    refresh();
    return ownVote;
  };
  window.addEventListener("storage", (event) => {
    if (event.key === key || event.key === null) refresh();
  });
  setConnection(true);
  refresh();
}

async function startFirebase() {
  const [appSdk, authSdk, dbSdk] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js"),
  ]);
  const app = appSdk.initializeApp(firebaseConfig);
  const auth = authSdk.getAuth(app);
  const db = dbSdk.getDatabase(app);
  await auth.authStateReady();
  const user = auth.currentUser ?? (await authSdk.signInAnonymously(auth)).user;
  const path = "polls/" + poll.id + "/votes";
  const voteRef = dbSdk.ref(db, path + "/" + user.uid);
  saveVote = async (choice) => {
    const result = await dbSdk.runTransaction(
      voteRef, (current) => current === null ? choice : undefined, { applyLocally: false },
    );
    return result.snapshot.val();
  };
  dbSdk.onValue(dbSdk.ref(db, path), (snapshot) => showVotes(snapshot.val() ?? {}, user.uid), showError);
  dbSdk.onValue(dbSdk.ref(db, ".info/connected"), (snapshot) => setConnection(snapshot.val() === true));
}

function showError(error) {
  console.error(error);
  loaded = false;
  setConnection(false);
  message.textContent = "Не удалось подключить голосование. Проверьте настройки и обновите страницу.";
}

try {
  if (demo) startDemo();
  else await startFirebase();
} catch (error) {
  showError(error);
}
