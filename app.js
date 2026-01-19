let currentUser = null;
let sectionIndex = 0;
let exerciseIndex = 0;
let timeLeft = 0;
let totalTime = 0;
let timerInterval = null;
let pauseInterval = null;

/* -------- UTIL -------- */
function showScreen(id) {
  document.querySelectorAll(".screen").forEach(s =>
    s.classList.remove("active")
  );
  document.getElementById(id).classList.add("active");
}

function speak(text) {
  speechSynthesis.cancel();
  const msg = new SpeechSynthesisUtterance(text);
  msg.lang = "pt-BR";
  speechSynthesis.speak(msg);
}

function beep() {
  const ctx = new AudioContext();
  const osc = ctx.createOscillator();
  osc.frequency.value = 880;
  osc.connect(ctx.destination);
  osc.start();
  setTimeout(() => {
    osc.stop();
    ctx.close();
  }, 150);
}

/* -------- USUÁRIO -------- */
function selectUser(user) {
  currentUser = user;
  loadCalendar();
  showScreen("screen-dashboard");
}

/* -------- CALENDÁRIO -------- */
function loadCalendar() {
  const now = new Date();

  const months = [
    "Janeiro","Fevereiro","Março","Abril","Maio","Junho",
    "Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"
  ];

  const days = [
    "Domingo","Segunda","Terça","Quarta",
    "Quinta","Sexta","Sábado"
  ];

  document.getElementById("month").innerText = months[now.getMonth()];
  document.getElementById("day-number").innerText = now.getDate();
  document.getElementById("day-name").innerText = days[now.getDay()];
  loadStreak();
}

/* -------- STORAGE -------- */
function getUserData() {
  const key = "calistenia_" + currentUser;
  const data = localStorage.getItem(key);

  if (!data) {
    return { streak: 0, lastTraining: null, history: [] };
  }
  return JSON.parse(data);
}

function saveUserData(data) {
  localStorage.setItem("calistenia_" + currentUser, JSON.stringify(data));
}

function loadStreak() {
  const data = getUserData();
  document.getElementById("streak").innerText =
    `🔥 ${data.streak} dias seguidos`;
}

/* -------- TREINO -------- */
function startWorkout() {
  sectionIndex = 0;
  exerciseIndex = 0;
  showScreen("screen-workout");
  loadExercise();
}

function loadExercise() {
  clearInterval(timerInterval);
  const section = workout[sectionIndex];
  const ex = section.exercises[exerciseIndex];

  document.getElementById("section-title").innerText = section.section;
  document.getElementById("exercise-name").innerText = ex.name;
  document.getElementById("exercise-desc").innerText = ex.desc;

  speak(`${ex.name}. ${ex.desc}`);

  if (ex.type === "time") {
    totalTime = ex.duration;
    timeLeft = totalTime;
    document.getElementById("timer").innerText = timeLeft;
    startTimer();
  } else {
    document.getElementById("timer").innerText = `${ex.reps}x`;
    speak(`Faça ${ex.reps} repetições`);
  }
}

function startTimer() {
  updateProgress("progress-fill", 1);

  timerInterval = setInterval(() => {
    timeLeft--;
    document.getElementById("timer").innerText = timeLeft;
    updateProgress("progress-fill", timeLeft / totalTime);

    if (timeLeft <= 5 && timeLeft > 0) speak(timeLeft);
    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      beep();
      startPause();
    }
  }, 1000);
}

function startPause() {
  showScreen("screen-pause");
  let t = 10;
  document.getElementById("pause-timer").innerText = t;
  updateProgress("pause-fill", 1);
  speak("Prepare-se");

  pauseInterval = setInterval(() => {
    t--;
    document.getElementById("pause-timer").innerText = t;
    updateProgress("pause-fill", t / 10);

    if (t <= 0) {
      clearInterval(pauseInterval);
      nextExercise();
    }
  }, 1000);
}

function nextExercise() {
  exerciseIndex++;
  showScreen("screen-workout");

  if (exerciseIndex >= workout[sectionIndex].exercises.length) {
    exerciseIndex = 0;
    sectionIndex++;
    if (sectionIndex >= workout.length) {
      finishWorkout();
      return;
    }
  }
  loadExercise();
}

function finishWorkout() {
  const data = getUserData();
  const today = new Date().toISOString().split("T")[0];

  if (data.lastTraining !== today) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const y = yesterday.toISOString().split("T")[0];

    data.streak = (data.lastTraining === y) ? data.streak + 1 : 1;
    data.lastTraining = today;
    data.history.push(today);
    saveUserData(data);
  }

  speak("Treino concluído. Bom trabalho.");
  loadStreak();
  showScreen("screen-dashboard");
}

/* -------- BOTÕES -------- */
function completeExercise() {
  startPause();
}

function skipExercise() {
  speak("Exercício pulado");
  startPause();
}

function addTime() {
  timeLeft += 10;
  totalTime += 10;
}

/* -------- BARRA -------- */
function updateProgress(id, ratio) {
  document.getElementById(id).style.width = `${ratio * 100}%`;
}
