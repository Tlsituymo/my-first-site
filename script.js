const $ = (id) => document.getElementById(id);

const studentCount = $("studentCount");
const rowCount = $("rowCount");
const colCount = $("colCount");
const selectedNumber = $("selectedNumber");
const numberPicker = $("numberPicker");
const blockHint = $("blockHint");
const seatGrid = $("seatGrid");
const capacityInfo = $("capacityInfo");
const seatSummary = $("seatSummary");
const statusText = $("status");
const shuffleButton = $("shuffleButton");

let fixedSeats = {};       // { seatIndex: studentNumber }
let blockedSeats = new Set();
let randomSeats = {};      // { seatIndex: studentNumber }
let hasResult = false;

for (let n = 3; n <= 20; n++) rowCount.add(new Option(`${n}列`, n));
for (let n = 4; n <= 20; n++) colCount.add(new Option(`${n}席`, n));
rowCount.value = "6";
colCount.value = "8";

function mode() {
  return document.querySelector('input[name="mode"]:checked').value;
}
function totalSeats() {
  return Number(rowCount.value) * Number(colCount.value);
}
function count() {
  return Math.max(1, Math.min(100, Number(studentCount.value) || 1));
}
function fixedNumbers() {
  return Object.values(fixedSeats);
}
function updateNumberOptions() {
  const previous = Number(selectedNumber.value) || 1;
  selectedNumber.innerHTML = "";
  for (let i = 1; i <= count(); i++) {
    const option = new Option(`${i}番${fixedNumbers().includes(i) ? "（指定済み）" : ""}`, i);
    option.disabled = fixedNumbers().includes(i);
    selectedNumber.add(option);
  }
  const next = !fixedNumbers().includes(previous) && previous <= count()
    ? previous
    : Array.from({length: count()}, (_, i) => i + 1).find(x => !fixedNumbers().includes(x));
  selectedNumber.value = String(next || 1);
}
function clearRandomResult() {
  randomSeats = {};
  hasResult = false;
}
function updateStatus() {
  const available = totalSeats() - blockedSeats.size;
  const fixedCount = Object.keys(fixedSeats).length;
  capacityInfo.textContent = `座席数 ${totalSeats()}席 ／ 使用可能 ${available}席`;
  seatSummary.textContent = `固定 ${fixedCount}人・使用禁止 ${blockedSeats.size}席`;
  const enough = count() <= available;
  shuffleButton.disabled = !enough || fixedCount > count();
  if (!enough) statusText.textContent = `人数（${count()}人）に対して使用可能な席が${available}席しかありません。座席数を増やすか、使用禁止席を解除してください。`;
  else if (hasResult) statusText.textContent = `席替え完了！ ${count()}人を配置しました。`;
  else statusText.textContent = "番号指定や使用禁止席を設定して、ランダム席替えを押してね。";
}
function render() {
  const cols = Number(colCount.value);
  seatGrid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
  seatGrid.innerHTML = "";
  for (let i = 0; i < totalSeats(); i++) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "seat";
    button.setAttribute("aria-label", `座席 ${i + 1}`);
    if (blockedSeats.has(i)) {
      button.classList.add("blocked");
      button.textContent = "×";
      button.title = "使用禁止席";
    } else if (Object.hasOwn(fixedSeats, i)) {
      button.classList.add("fixed");
      button.textContent = fixedSeats[i];
      button.title = `${fixedSeats[i]}番（固定）`;
    } else if (Object.hasOwn(randomSeats, i)) {
      button.classList.add("random");
      button.textContent = randomSeats[i];
      button.title = `${randomSeats[i]}番（ランダム）`;
    } else {
      button.classList.add("empty");
      button.textContent = "";
      button.title = "空席";
    }
    button.addEventListener("click", () => handleSeatClick(i));
    seatGrid.append(button);
  }
  updateNumberOptions();
  updateStatus();
}
function handleSeatClick(index) {
  if (mode() === "block") {
    if (Object.hasOwn(fixedSeats, index)) {
      statusText.textContent = "番号指定済みの席は、先に番号指定を解除してね。";
      return;
    }
    if (blockedSeats.has(index)) blockedSeats.delete(index);
    else blockedSeats.add(index);
  } else {
    if (blockedSeats.has(index)) {
      statusText.textContent = "使用禁止席には番号を指定できません。";
      return;
    }
    const number = Number(selectedNumber.value);
    // 同じ番号が別の席に指定されていたら移動する
    for (const key of Object.keys(fixedSeats)) {
      if (fixedSeats[key] === number) delete fixedSeats[key];
    }
    if (Object.hasOwn(fixedSeats, index)) {
      // クリックした固定席を空席にする
      delete fixedSeats[index];
    } else {
      fixedSeats[index] = number;
    }
  }
  clearRandomResult();
  render();
}
function shuffle() {
  const availableSeats = [];
  for (let i = 0; i < totalSeats(); i++) {
    if (!blockedSeats.has(i) && !Object.hasOwn(fixedSeats, i)) availableSeats.push(i);
  }
  const numbers = Array.from({length: count()}, (_, i) => i + 1)
    .filter(number => !fixedNumbers().includes(number));

  // Fisher-Yates shuffle
  for (let i = numbers.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
  }

  randomSeats = {};
  availableSeats.forEach((seat, index) => {
    if (numbers[index] !== undefined) randomSeats[seat] = numbers[index];
  });
  hasResult = true;
  render();
}
function resetAll() {
  fixedSeats = {};
  blockedSeats = new Set();
  randomSeats = {};
  hasResult = false;
  render();
}

studentCount.addEventListener("change", () => {
  studentCount.value = count();
  // 人数を減らした場合、範囲外の固定番号を解除
  for (const key of Object.keys(fixedSeats)) {
    if (fixedSeats[key] > count()) delete fixedSeats[key];
  }
  clearRandomResult();
  render();
});
rowCount.addEventListener("change", () => {
  const max = totalSeats();
  blockedSeats = new Set([...blockedSeats].filter(i => i < max));
  fixedSeats = Object.fromEntries(Object.entries(fixedSeats).filter(([i]) => Number(i) < max));
  clearRandomResult();
  render();
});
colCount.addEventListener("change", () => {
  const max = totalSeats();
  blockedSeats = new Set([...blockedSeats].filter(i => i < max));
  fixedSeats = Object.fromEntries(Object.entries(fixedSeats).filter(([i]) => Number(i) < max));
  clearRandomResult();
  render();
});
selectedNumber.addEventListener("change", () => {});
document.querySelectorAll('input[name="mode"]').forEach(radio => {
  radio.addEventListener("change", () => {
    const fixing = mode() === "fix";
    numberPicker.classList.toggle("hidden", !fixing);
    blockHint.classList.toggle("hidden", fixing);
  });
});
shuffleButton.addEventListener("click", shuffle);
$("clearResultButton").addEventListener("click", () => {
  clearRandomResult();
  render();
});
$("clearFixedButton").addEventListener("click", () => {
  fixedSeats = {};
  clearRandomResult();
  render();
});
$("resetButton").addEventListener("click", resetAll);

render();
