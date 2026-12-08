const DEMO_CSV = [
  "Source,Value",
  "Facebook Ads,1200",
  "Google Analytics,950",
  "Email Campaign,640",
  "Organic Search,1480"
].join("\n");

const userInput = document.getElementById("userInput");
const loginBtn = document.getElementById("loginBtn");
const logoutBtn = document.getElementById("logoutBtn");
const authStatus = document.getElementById("authStatus");

const demoBtn = document.getElementById("demoBtn");
const analyzeBtn = document.getElementById("analyzeBtn");
const csvFileInput = document.getElementById("csvFileInput");
const csvTextarea = document.getElementById("csvTextarea");
const dataStatus = document.getElementById("dataStatus");

const totalValueEl = document.getElementById("totalValue");
const avgValueEl = document.getElementById("avgValue");
const topSourceEl = document.getElementById("topSource");
const aiSummaryEl = document.getElementById("aiSummary");
const dataTableBody = document.getElementById("dataTableBody");

function setStatus(el, msg, isError = false) {
  el.textContent = msg;
  el.classList.toggle("error-text", isError);
}

function updateAuthUI() {
  const savedUser = localStorage.getItem("connector_user");
  if (savedUser) {
    setStatus(authStatus, `Logged in as: ${savedUser}`);
  } else {
    setStatus(authStatus, "Status: Guest (Not logged in)");
  }
}

loginBtn.addEventListener("click", () => {
  const name = userInput.value.trim();
  if (!name) {
    setStatus(authStatus, "Please enter a name or email first.", true);
    return;
  }
  localStorage.setItem("connector_user", name);
  userInput.value = "";
  updateAuthUI();
});

logoutBtn.addEventListener("click", () => {
  localStorage.removeItem("connector_user");
  localStorage.removeItem("connector_permission");
  updateAuthUI();
  setStatus(dataStatus, "Session reset.");
});

function parseCsvText(rawText) {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return [];
  }

  const rows = [];
  for (let i = 0; i < lines.length; i++) {
    const parts = lines[i].split(",").map((cell) => cell.trim());
    if (parts.length < 2) continue;

    const source = parts[0];
    const num = Number(parts[1].replace(/[^0-9.-]+/g, ""));

    // Skip header row if first row has non-numeric value
    if (i === 0 && Number.isNaN(num)) {
      continue;
    }

    if (source && !Number.isNaN(num) && Number.isFinite(num)) {
      rows.push({ source, value: num });
    }
  }
  return rows;
}

function renderReport(rows) {
  dataTableBody.innerHTML = "";

  if (!rows.length) {
    totalValueEl.textContent = "0";
    avgValueEl.textContent = "0";
    topSourceEl.textContent = "—";
    aiSummaryEl.textContent = "No valid numeric rows found. Check your CSV format (Source,Value).";

    const emptyTr = document.createElement("tr");
    const emptyTd = document.createElement("td");
    emptyTd.colSpan = 2;
    emptyTd.textContent = "No valid data to display.";
    emptyTr.appendChild(emptyTd);
    dataTableBody.appendChild(emptyTr);
    return;
  }

  let total = 0;
  let bestRow = rows[0];

  rows.forEach((row) => {
    total += row.value;
    if (row.value > bestRow.value) {
      bestRow = row;
    }

    const tr = document.createElement("tr");
    const tdSource = document.createElement("td");
    const tdValue = document.createElement("td");

    tdSource.textContent = row.source;
    tdValue.textContent = row.value.toLocaleString();

    tr.appendChild(tdSource);
    tr.appendChild(tdValue);
    dataTableBody.appendChild(tr);
  });

  const avg = rows.length > 0 ? total / rows.length : 0;
  const sharePercent = total > 0 ? ((bestRow.value / total) * 100).toFixed(1) : "0.0";

  totalValueEl.textContent = total.toLocaleString();
  avgValueEl.textContent = Math.round(avg).toLocaleString();
  topSourceEl.textContent = bestRow.source;

  aiSummaryEl.textContent =
    `AI Insight: Across ${rows.length} connected sources, total value is ${total.toLocaleString()}. ` +
    `"${bestRow.source}" leads with ${bestRow.value.toLocaleString()} (${sharePercent}% of total).`;
}

demoBtn.addEventListener("click", () => {
  localStorage.setItem("connector_permission", "granted");
  csvTextarea.value = DEMO_CSV;
  setStatus(dataStatus, "Permission granted: Demo main account loaded.");
  renderReport(parseCsvText(DEMO_CSV));
});

analyzeBtn.addEventListener("click", () => {
  const rows = parseCsvText(csvTextarea.value);
  if (!rows.length) {
    setStatus(dataStatus, "Could not read valid rows. Use format: Source,Value", true);
    renderReport([]);
    return;
  }
  setStatus(dataStatus, `Loaded ${rows.length} rows successfully.`);
  renderReport(rows);
});

csvFileInput.addEventListener("change", (event) => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    const content = String(e.target && e.target.result ? e.target.result : "");
    csvTextarea.value = content;
    const rows = parseCsvText(content);
    if (!rows.length) {
      setStatus(dataStatus, "CSV uploaded, but no valid numeric rows found.", true);
    } else {
      setStatus(dataStatus, `Uploaded "${file.name}" (${rows.length} rows).`);
    }
    renderReport(rows);
  };
  reader.onerror = () => {
    setStatus(dataStatus, "Failed to read the selected file.", true);
  };
  reader.readAsText(file);
});

// Initialize default demo preview
csvTextarea.value = DEMO_CSV;
updateAuthUI();
renderReport(parseCsvText(DEMO_CSV));
                           
