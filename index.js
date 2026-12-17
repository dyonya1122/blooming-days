
const today = new Date();
today.setHours(0, 0, 0, 0);

let viewYear = today.getFullYear();
let viewMonth = today.getMonth();
let selectedDate = null;

const monthTitle = document.getElementById("month-title");
const calendarDays = document.getElementById("calendar-days");
const status = document.getElementById("status");
const dateDetail = document.getElementById("date-detail");

let records = [];

try {
  records = JSON.parse(localStorage.getItem("periodRecords") || "[]");
  if (!Array.isArray(records)) records = [];
} catch {
  records = [];
}

const DEFAULT_CYCLE = 30;

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function fromKey(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = fromKey(value);
  return !isNaN(date.getTime()) && dateKey(date) === value;
}

function saveRecords() {
  localStorage.setItem("periodRecords", JSON.stringify(records));
  renderCalendar();
  updateStatus();
}

function getCycleLength() {
  const starts = records.map(r => r.start).sort();
  const intervals = [];

  for (let i = 1; i < starts.length; i++) {
    const diff = Math.round(
      (fromKey(starts[i]) - fromKey(starts[i - 1])) / 86400000
    );
    if (diff > 0) intervals.push(diff);
  }

  if (!intervals.length) return DEFAULT_CYCLE;

  return Math.round(
    intervals.reduce((a, b) => a + b, 0) / intervals.length
  );
}

function getPrediction() {
  if (!records.length) return null;

  const latest = records.map(r => r.start).sort().pop();
  const cycle = getCycleLength();
  const nextPeriod = addDays(fromKey(latest), cycle);
  const ovulation = addDays(nextPeriod, -14);
  const fertileStart = addDays(ovulation, -5);

  return {
    cycle,
    nextPeriod,
    ovulation,
    fertileStart,
    fertileEnd: ovulation
  };
}

function getDateInfo(date) {
  const key = dateKey(date);
  const prediction = getPrediction();

  const period = records.some(r =>
    key >= r.start && key <= (r.end || r.start)
  );

  if (period) return "🌸 생리 기록일";

  if (prediction) {
    if (key === dateKey(prediction.nextPeriod)) {
      return "🌷 다음 생리 예정일";
    }

    if (key === dateKey(prediction.ovulation)) {
      return "🔮 예상 배란일";
    }

    if (
      key >= dateKey(prediction.fertileStart) &&
      key <= dateKey(prediction.fertileEnd)
    ) {
      return "💜 예상 가임기";
    }
  }

  if (key === dateKey(today)) return "💙 오늘";

  return "일반 날짜";
}

function showDateDetail(date) {
  selectedDate = dateKey(date);

  const prediction = getPrediction();
  const key = dateKey(date);

  let info = getDateInfo(date);

  if (prediction) {
    if (key === dateKey(prediction.nextPeriod)) {
      info += " (추정)";
    }
    if (key === dateKey(prediction.ovulation)) {
      info += " (추정)";
    }
    if (
      key >= dateKey(prediction.fertileStart) &&
      key <= dateKey(prediction.fertileEnd)
    ) {
      info += " (추정)";
    }
  }

  dateDetail.textContent = `${key} · ${info}`;
  renderCalendar();
}

function renderCalendar() {
  calendarDays.innerHTML = "";

  monthTitle.textContent = `${viewYear}년 ${viewMonth + 1}월`;

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const lastDate = new Date(viewYear, viewMonth + 1, 0).getDate();
  const prediction = getPrediction();

  for (let i = 0; i < firstDay; i++) {
    calendarDays.appendChild(document.createElement("span"));
  }

  for (let day = 1; day <= lastDate; day++) {
    const date = new Date(viewYear, viewMonth, day);
    const key = dateKey(date);
    const cell = document.createElement("span");

    cell.textContent = day;
    cell.style.cursor = "pointer";
    cell.style.borderRadius = "50%";
    cell.style.display = "block";

    const period = records.some(r =>
      key >= r.start && key <= (r.end || r.start)
    );

    if (prediction && key === dateKey(prediction.nextPeriod)) {
      cell.style.background = "#f5c5d8";
      cell.style.color = "#a94d75";
    } else if (prediction && key === dateKey(prediction.ovulation)) {
      cell.style.background = "#cbb1eb";
      cell.style.color = "#ffffff";
    } else if (
      prediction &&
      key >= dateKey(prediction.fertileStart) &&
      key <= dateKey(prediction.fertileEnd)
    ) {
      cell.style.background = "#eee5fa";
      cell.style.color = "#8865ae";
    }

    // 생리 기록일: 연분홍색, 테두리 없음
    if (period) {
      cell.style.background = "#fff0f5";
      cell.style.color = "#c66f91";
      cell.style.borderRadius = "48% 52% 45% 55%";
      cell.style.border = "none";
      cell.style.fontWeight = "bold";
      cell.style.boxShadow = "none";
    }

    // 선택한 날짜에만 파란 동그라미 표시
    if (key === selectedDate) {
      cell.style.outline = "2px solid #8aadd3";
      cell.style.outlineOffset = "-2px";
    }

    cell.addEventListener("click", () => {
      showDateDetail(date);
    });

    calendarDays.appendChild(cell);
  }
}

function updatePrediction() {
  let panel = document.getElementById("prediction-panel");

  if (!panel) {
    panel = document.createElement("div");
    panel.id = "prediction-panel";
    panel.style.marginTop = "18px";
    status.parentNode.appendChild(panel);
  }

  const prediction = getPrediction();

  if (!prediction) {
    panel.textContent = "기록이 쌓이면 주기를 예측해 드려요.";
    return;
  }

  panel.innerHTML = `
    <h3 style="color:#638bb8">나의 주기 예측 🌷</h3>
    <p>평균 주기: 약 ${prediction.cycle}일</p>
    <p>다음 생리 예정일: <b>${dateKey(prediction.nextPeriod)}</b></p>
    <p>예상 배란일: <b>${dateKey(prediction.ovulation)}</b></p>
    <p>예상 가임기: <b>${dateKey(prediction.fertileStart)} ~ ${dateKey(prediction.fertileEnd)}</b></p>
    <small style="color:#94a3b5">
      실제 생리일과 배란일은 예측과 다를 수 있어요.
    </small>
  `;
}

function updateHistory() {
  let panel = document.getElementById("history-panel");

  if (!panel) {
    panel = document.createElement("section");
    panel.id = "history-panel";
    panel.style.background = "#ffffff";
    panel.style.borderRadius = "20px";
    panel.style.padding = "20px";
    panel.style.marginTop = "18px";
    document.querySelector(".record").appendChild(panel);
  }

  panel.innerHTML = `
    <h3 style="color:#638bb8">나의 생리 기록 관리 🌷</h3>
  `;

  if (records.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "아직 저장된 기록이 없어요.";
    panel.appendChild(empty);
  }

  records
    .map((record, index) => ({ record, index }))
    .sort((a, b) => b.record.start.localeCompare(a.record.start))
    .forEach(({ record, index }) => {
      const item = document.createElement("div");
      item.style.padding = "12px 0";
      item.style.borderBottom = "1px solid #edf1f6";

      const info = document.createElement("p");
      info.textContent = `${record.start} ~ ${record.end || "진행 중"}`;
      info.style.color = "#587da6";
      item.appendChild(info);

      const edit = document.createElement("button");
      edit.textContent = "날짜 수정";

      edit.onclick = () => {
        const newStart = prompt(
          "시작일 (YYYY-MM-DD)",
          record.start
        );
        if (newStart === null) return;

        if (!isValidDate(newStart)) {
          alert("올바른 시작일을 입력해 주세요.");
          return;
        }

        const newEnd = prompt(
          "종료일 (YYYY-MM-DD), 진행 중이면 빈칸",
          record.end || ""
        );
        if (newEnd === null) return;

        if (newEnd && !isValidDate(newEnd)) {
          alert("올바른 종료일을 입력해 주세요.");
          return;
        }

        if (newEnd && newEnd < newStart) {
          alert("종료일은 시작일보다 빠를 수 없어요.");
          return;
        }

        if (
          records.some((r, i) =>
            i !== index && !newEnd && !r.end
          )
        ) {
          alert("이미 진행 중인 기록이 있어요.");
          return;
        }

        records[index] = {
          start: newStart,
          end: newEnd || null
        };

        saveRecords();
      };

      const remove = document.createElement("button");
      remove.textContent = "이 기록 삭제";
      remove.style.background = "#f9e8ee";
      remove.style.color = "#b66b87";

      remove.onclick = () => {
        if (!confirm("이 기록을 삭제할까요?")) return;
        records.splice(index, 1);
        saveRecords();
      };

      item.appendChild(edit);
      item.appendChild(remove);
      panel.appendChild(item);
    });

  const clear = document.createElement("button");
  clear.textContent = "전체 기록 초기화";
  clear.style.background = "#f9e8ee";
  clear.style.color = "#b66b87";

  clear.onclick = () => {
    if (!confirm("모든 기록을 삭제할까요? 되돌릴 수 없어요.")) return;
    records = [];
    saveRecords();
  };

  panel.appendChild(clear);
}

function updateStatus() {
  const active = records.find(r => !r.end);

  if (active) {
    status.textContent = `생리 시작일: ${active.start} · 진행 중`;
  } else if (records.length) {
    const last = records.slice().sort((a, b) =>
      a.start.localeCompare(b.start)
    ).pop();

    status.textContent = `최근 기록: ${last.start} ~ ${last.end}`;
  } else {
    status.textContent = "아직 기록이 없어요.";
  }

  updatePrediction();
  updateHistory();
}

document.getElementById("prev-month").addEventListener("click", () => {
  viewMonth--;
  if (viewMonth < 0) {
    viewMonth = 11;
    viewYear--;
  }
  selectedDate = null;
  dateDetail.textContent = "날짜를 선택하면 상세 정보가 표시돼요.";
  renderCalendar();
});

document.getElementById("next-month").addEventListener("click", () => {
  viewMonth++;
  if (viewMonth > 11) {
    viewMonth = 0;
    viewYear++;
  }
  selectedDate = null;
  dateDetail.textContent = "날짜를 선택하면 상세 정보가 표시돼요.";
  renderCalendar();
});

document.getElementById("start-btn").addEventListener("click", () => {
  if (records.some(r => !r.end)) {
    alert("이미 진행 중인 기록이 있어요!");
    return;
  }

  records.push({
    start: dateKey(today),
    end: null
  });

  saveRecords();
});

document.getElementById("end-btn").addEventListener("click", () => {
  const active = records.find(r => !r.end);

  if (!active) {
    alert("먼저 생리 시작을 기록해 주세요!");
    return;
  }

  active.end = dateKey(today);
  saveRecords();
});

renderCalendar();
updateStatus();
showDateDetail(today);
