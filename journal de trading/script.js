// Daily Trading Journal - script.js
// Storage keys
const STORAGE_KEY = 'dtj_entries_v1';
const BALANCE_KEY = 'dtj_initial_balance_v1';

// Elements
const startBtn = document.getElementById('startJournal');
const balanceModal = document.getElementById('balanceModal');
const saveInitial = document.getElementById('saveInitial');
const cancelInitial = document.getElementById('cancelInitial');
const initialBalanceInput = document.getElementById('initialBalance');
const currentBalanceEl = document.getElementById('currentBalance');
const displayBalanceEl = document.getElementById('displayBalance');
const totalProfitEl = document.getElementById('totalProfit');
const growthPctEl = document.getElementById('growthPct');
const daysFilledEl = document.getElementById('daysFilled');
const streakMsg = document.getElementById('streakMsg');
const entryForm = document.getElementById('entryForm');
const dateInput = document.getElementById('dateInput');
const plInput = document.getElementById('plInput');
const tradesInput = document.getElementById('tradesInput');
const notesInput = document.getElementById('notesInput');
const historyBody = document.getElementById('historyBody');
const resetBtn = document.getElementById('resetBtn');
const animBadge = document.getElementById('animBadge');
const quoteEl = document.getElementById('quote');

let entries = []; // array of {date, pl, trades, notes, balance}
let initialBalance = null;

// Quotes
const quotes = [
  "Discipline > Emotion",
  "Petits gains répétés créent de grandes richesses.",
  "Le plan bat l'impulsion.",
  "Gère ton risque avant de chercher du gain.",
  "Les pertes enseignent plus que les gains."
];

function randomQuote(){
  return quotes[Math.floor(Math.random()*quotes.length)];
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    entries = raw ? JSON.parse(raw) : [];
  } catch(e){ entries = []; }
  const bal = localStorage.getItem(BALANCE_KEY);
  initialBalance = bal !== null ? Number(bal) : null;
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function setInitialBalance(amount){
  initialBalance = Number(amount);
  localStorage.setItem(BALANCE_KEY, String(initialBalance));
}

function computeStats(){
  const days = entries.length;
  const totalProfit = entries.reduce((s,e)=>s+Number(e.pl),0);
  const currentBalance = initialBalance + totalProfit;
  const growthPct = initialBalance ? ((currentBalance - initialBalance)/initialBalance*100) : 0;
  return {days, totalProfit, currentBalance, growthPct};
}

function updateUI(){
  const stats = computeStats();
  displayBalanceEl.textContent = `€${stats.currentBalance.toFixed(2)}`;
  document.getElementById('currentBalance').querySelector('.font-mono').textContent = `€${stats.currentBalance.toFixed(2)}`;
  totalProfitEl.textContent = `€${stats.totalProfit.toFixed(2)}`;
  growthPctEl.textContent = `${stats.growthPct.toFixed(2)}%`;
  daysFilledEl.textContent = `${stats.days}`;
  // streak
  const streak = computeStreak();
  streakMsg.textContent = `🔥 Tu as rempli ton journal ${streak} jours d'affilée !`;
  // badges
  const badge = computeBadge(streak);
  if(badge) streakMsg.textContent += ` — ${badge}`;
  renderHistory();
  renderChart();
}

function computeStreak(){
  if(entries.length===0) return 0;
  // sort by date descending
  const sorted = [...entries].sort((a,b)=>new Date(b.date)-new Date(a.date));
  let streak = 0;
  let day = new Date();
  day.setHours(0,0,0,0);
  for(const e of sorted){
    const d = new Date(e.date);
    d.setHours(0,0,0,0);
    const diff = (day - d)/(1000*60*60*24);
    if(diff===0 || diff===streak) {
      streak++;
      // continue
    } else break;
    day.setDate(day.getDate()-1);
  }
  return streak;
}

function computeBadge(streak){
  if(streak>=10) return `Badge: 🔥 ${streak} jours (10+)`;
  if(streak>=5) return `Badge: ⭐ ${streak} jours (5)`;
  return '';
}

function renderHistory(){
  historyBody.innerHTML = '';
  const sorted = [...entries].sort((a,b)=>new Date(b.date)-new Date(a.date));
  for(const e of sorted){
    const tr = document.createElement('tr');
    tr.className = 'border-t border-gray-800';
    tr.innerHTML = `
      <td class="py-3">${new Date(e.date).toLocaleDateString()}</td>
      <td>€${Number(e.pl).toFixed(2)}</td>
      <td>€${Number(e.balance).toFixed(2)}</td>
      <td>${e.trades}</td>
      <td class="text-gray-400">${(e.notes||'')}</td>
    `;
    historyBody.appendChild(tr);
  }
}

let chart = null;
function renderChart(){
  const ctx = document.getElementById('growthChart').getContext('2d');
  const sorted = [...entries].sort((a,b)=>new Date(a.date)-new Date(b.date));
  const labels = [];
  const data = [];
  let running = initialBalance || 0;
  // start with initial balance as first point
  if(initialBalance!==null){
    labels.push('Start');
    data.push(running);
  }
  for(const e of sorted){
    running = Number(e.balance);
    labels.push(new Date(e.date).toLocaleDateString());
    data.push(running);
  }
  if(chart) chart.destroy();
  chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Solde',
        data,
        borderColor: '#00b4ff',
        backgroundColor: 'rgba(0,180,255,0.08)',
        tension: 0.25,
        pointRadius: 3
      }]
    },
    options: {
      responsive: true,
      plugins: {legend:{display:false}},
      scales: {
        x: {grid:{display:false}, ticks:{color:'#9ca3af'}},
        y: {ticks:{color:'#9ca3af'}}
      }
    }
  });
}

// Helpers
function showModal(){ balanceModal.classList.remove('hidden'); }
function hideModal(){ balanceModal.classList.add('hidden'); }

// Event handlers
startBtn.addEventListener('click', ()=>{
  if(initialBalance===null){
    showModal();
  } else {
    // focus the form date
    dateInput.focus();
  }
});

saveInitial.addEventListener('click', ()=>{
  const v = initialBalanceInput.value;
  if(!v || isNaN(Number(v))){
    initialBalanceInput.classList.add('border-red-500');
    return;
  }
  setInitialBalance(Number(v));
  hideModal();
  updateUI();
});
cancelInitial.addEventListener('click', ()=>{
  hideModal();
});

entryForm.addEventListener('submit', (ev)=>{
  ev.preventDefault();
  if(initialBalance===null){ showModal(); return; }
  const date = dateInput.value || new Date().toISOString().slice(0,10);
  const pl = Number(plInput.value) || 0;
  const trades = Number(tradesInput.value) || 0;
  const notes = notesInput.value || '';
  // compute new balance
  const prevTotalProfit = entries.reduce((s,e)=>s+Number(e.pl),0);
  const newBalance = Number(initialBalance) + prevTotalProfit + pl;
  const entry = {date, pl, trades, notes, balance: newBalance};
  // if an entry already exists for the date, replace
  const idx = entries.findIndex(e=>e.date===date);
  if(idx>=0) entries[idx]=entry; else entries.push(entry);
  save();
  // animation
  animBadge.classList.remove('hidden');
  setTimeout(()=>animBadge.classList.add('hidden'), 1500);
  // quote
  quoteEl.textContent = `"${randomQuote()}"`;
  // clear inputs
  plInput.value=''; tradesInput.value=''; notesInput.value='';
  updateUI();
});

resetBtn.addEventListener('click', ()=>{
  if(confirm('Confirmer la réinitialisation : toutes les données locales seront effacées ?')){
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(BALANCE_KEY);
    entries = [];
    initialBalance = null;
    updateUI();
    showModal();
  }
});

// Initialize defaults
function initDefaults(){
  load();
  // set date input to today
  const today = new Date().toISOString().slice(0,10);
  dateInput.value = today;
  // show modal if no initial
  if(initialBalance===null){
    showModal();
  }
  // initial quote
  quoteEl.textContent = `"${randomQuote()}"`;
  updateUI();
}

initDefaults();
