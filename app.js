const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

const STORE = "gymcore_v1";
const todayISO = () => new Date().toISOString().slice(0, 10);

const dayNames = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

const quotes = [
  "La constancia se construye con pequeños pasos.",
  "Cada sesión es una oportunidad para aprender.",
  "Escucha tu cuerpo y celebra tu proceso.",
  "No necesitas hacerlo perfecto: empieza a tu ritmo.",
  "El descanso también forma parte del progreso."
];

const defaultExercises = [
  ["Press de banca", "Pecho", "Barra", "Fuerza", "▰", "Movimiento de empuje horizontal para trabajar el pecho."],
  ["Flexiones", "Pecho", "Peso corporal", "Básico", "◇", "Empuje horizontal utilizando el peso corporal."],
  ["Press inclinado con mancuernas", "Pecho", "Mancuernas", "Fuerza", "▰", "Variante de empuje con inclinación."],
  ["Remo con mancuerna", "Espalda", "Mancuernas", "Fuerza", "⌁", "Tracción horizontal para la espalda."],
  ["Jalón al pecho", "Espalda", "Máquina", "Básico", "↟", "Tracción vertical en polea."],
  ["Sentadilla", "Piernas", "Peso corporal", "Básico", "◒", "Patrón de sentadilla para trabajar el tren inferior."],
  ["Prensa de piernas", "Piernas", "Máquina", "Básico", "▤", "Empuje de piernas guiado en máquina."],
  ["Peso muerto rumano", "Piernas", "Barra", "Intermedio", "⌁", "Bisagra de cadera con control del movimiento."],
  ["Press militar", "Hombros", "Mancuernas", "Intermedio", "↥", "Empuje vertical para hombros."],
  ["Elevaciones laterales", "Hombros", "Mancuernas", "Básico", "✣", "Movimiento de elevación lateral controlada."],
  ["Curl de bíceps", "Brazos", "Mancuernas", "Básico", "∩", "Flexión de codo para bíceps."],
  ["Extensión de tríceps", "Brazos", "Máquina", "Básico", "↗", "Extensión de codo en polea."],
  ["Plancha", "Core", "Peso corporal", "Básico", "▱", "Ejercicio isométrico de estabilidad."],
  ["Dead bug", "Core", "Peso corporal", "Básico", "✳", "Movimiento controlado de estabilidad del tronco."],
  ["Caminata", "Cardio", "Cardio", "Básico", "➜", "Actividad cardiovascular de intensidad adaptable."]
].map((e, i) => ({
  id: "ex" + i,
  name: e[0],
  muscle: e[1],
  equipment: e[2],
  level: e[3],
  symbol: e[4],
  description: e[5],
  favorite: false
}));

const seed = {
  profile: {
    name: "Usuario",
    level: "Principiante",
    focus: "Mixto",
    cardio: "Flexible",
    goal: "Bienestar general"
  },
  theme: "dark",
  routines: [
    {
      id: "r1",
      name: "Cuerpo completo",
      description: "Una rutina general para organizar una sesión equilibrada.",
      type: "General",
      exercises: [
        { id: "ex1", sets: 3, reps: 10 },
        { id: "ex3", sets: 3, reps: 10 },
        { id: "ex12", sets: 2, reps: 20 }
      ],
      created: Date.now()
    },
    {
      id: "r2",
      name: "Tren superior",
      description: "Movimientos de empuje y tracción para el tren superior.",
      type: "Fuerza",
      exercises: [
        { id: "ex0", sets: 3, reps: 8 },
        { id: "ex4", sets: 3, reps: 10 },
        { id: "ex9", sets: 2, reps: 12 }
      ],
      created: Date.now()
    },
    {
      id: "r3",
      name: "Piernas y estabilidad",
      description: "Ejercicios básicos para piernas y zona media.",
      type: "General",
      exercises: [
        { id: "ex5", sets: 3, reps: 10 },
        { id: "ex6", sets: 2, reps: 12 },
        { id: "ex13", sets: 2, reps: 10 }
      ],
      created: Date.now()
    }
  ],
  exercises: defaultExercises,
  sessions: [],
  plan: [],
  water: {},
  foods: {}
};

let data = loadData();
let selectedDay = todayISO();
let activeSession = null;

let timerSeconds = 90;
let timerRemaining = 90;
let timerInterval = null;
let timerRunning = false;

// CARGAR Y GUARDAR DATOS

function loadData() {
  try {
    const raw = localStorage.getItem(STORE);

    if (!raw) {
      return structuredClone(seed);
    }

    const parsed = JSON.parse(raw);

    return {
      ...structuredClone(seed),
      ...parsed,
      profile: {
        ...seed.profile,
        ...parsed.profile
      }
    };
  } catch (e) {
    console.warn("No se pudieron leer los datos guardados", e);
    return structuredClone(seed);
  }
}

function save() {
  localStorage.setItem(STORE, JSON.stringify(data));
  renderDashboardStats();
}

function toast(msg) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;

  $("#toastContainer").append(el);

  setTimeout(() => el.remove(), 2800);
}

function escapeHTML(s = "") {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function dateLabel(d) {
  return new Date(d + "T12:00:00").toLocaleDateString("es-CO", {
    day: "numeric",
    month: "short"
  });
}

function getExercise(id) {
  return data.exercises.find(e => e.id === id) ||
    defaultExercises.find(e => e.id === id);
}

// NAVEGACIÓN

function navigate(page) {
  $$(".page").forEach(p => {
    p.classList.toggle("active", p.id === "page-" + page);
  });

  $$(".nav-item").forEach(b => {
    b.classList.toggle("active", b.dataset.page === page);
  });

  const pageNames = {
    dashboard: "Resumen",
    routines: "Mis rutinas",
    workout: "Entrenamiento",
    planner: "Plan semanal",
    library: "Biblioteca",
    progress: "Mi progreso",
    nutrition: "Nutrición",
    profile: "Perfil y ajustes"
  };

  $("#pageCrumb").textContent = pageNames[page] || page;

  $("#sidebar").classList.remove("open");

  if (page === "dashboard") renderDashboard();
  if (page === "routines") renderRoutines();
  if (page === "workout") renderWorkoutOptions();
  if (page === "planner") renderPlanner();
  if (page === "library") renderLibrary();
  if (page === "progress") renderProgress();
  if (page === "nutrition") renderNutrition();
  if (page === "profile") renderProfile();

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// PERFIL Y TEMA

function applyTheme() {
  document.body.classList.toggle("light", data.theme === "light");

  $("#themeToggle").textContent =
    data.theme === "light" ? "☾" : "☼";
}

function setName() {
  let name = data.profile.name || "Usuario";

  $("#welcomeName").textContent = name;
  $("#sideName").textContent = name;
  $("#sideAvatar").textContent = name[0].toUpperCase();
  $("#topAvatar").textContent = name[0].toUpperCase();
}

// ESTADÍSTICAS

function renderDashboardStats() {
  const sessions = data.sessions || [];

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 6);

  const weekly = sessions.filter(s =>
    new Date(s.date + "T12:00:00") >= weekStart
  );

  const minutes = sessions.reduce(
    (a, s) => a + (s.minutes || 0),
    0
  );

  $("#statSessions").textContent = sessions.length;
  $("#statWeek").textContent = weekly.length;

  $("#statMinutes").innerHTML =
    minutes + ' <em>min</em>';

  $("#statRoutines").textContent = data.routines.length;
  $("#weekCount").textContent = weekly.length;

  $("#progressSessions").textContent = sessions.length;
  $("#progressMinutes").textContent = minutes;
  $("#progressRoutines").textContent = data.routines.length;
}

function renderDashboard() {
  setName();
  renderDashboardStats();

  $("#todayLabel").textContent =
    new Date().toLocaleDateString("es-CO", {
      weekday: "short",
      day: "numeric",
      month: "short"
    });

  $("#dailyQuote").textContent =
    quotes[new Date().getDate() % quotes.length];

  const upcoming = (data.plan || [])
    .filter(p => p.date >= todayISO())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3);

  $("#dashboardPlan").innerHTML = upcoming.length
    ? upcoming.map(p => `
      <div class="plan-row">
        <div class="day-chip">${dateLabel(p.date)}</div>
        <div>
          <strong>${escapeHTML(p.title)}</strong>
          <small>${escapeHTML(p.kind || "Actividad")}</small>
        </div>
      </div>
    `).join("")
    : `
      <div class="empty-state">
        Aún no tienes actividades próximas.<br>
        Organiza tu semana desde Plan semanal.
      </div>
    `;
}

// RUTINAS

function renderRoutines() {
  const q = ($("#routineSearch").value || "").toLowerCase();

  const list = data.routines.filter(r =>
    r.name.toLowerCase().includes(q)
  );

  $("#routineCount").textContent = `${list.length} rutinas`;

  $("#routineGrid").innerHTML = list.length
    ? list.map(r => `
      <article class="routine-card">
        <div class="routine-card-top">
          <div class="routine-symbol">✣</div>
          <span class="pill">${escapeHTML(r.type || "General")}</span>
        </div>

        <h3>${escapeHTML(r.name)}</h3>
        <p>${escapeHTML(r.description || "Rutina personalizada.")}</p>

        <div class="routine-meta">
          <span>▤ ${r.exercises.length} ejercicios</span>
          <span>◷ ${r.exercises.reduce((n, e) => n + (+e.sets || 0), 0)} series</span>
        </div>

        <div class="card-actions">
          <button class="mini-btn" data-start="${r.id}">Iniciar</button>
          <button class="mini-btn" data-edit="${r.id}">Editar</button>
          <button class="mini-btn" data-delete="${r.id}">Eliminar</button>
        </div>
      </article>
    `).join("")
    : `
      <div class="empty-state">
        No hay rutinas con ese nombre.
        Crea una nueva para comenzar.
      </div>
    `;
}

// MODALES

function modal(title, body) {
  $("#modalTitle").textContent = title;
  $("#modalBody").innerHTML = body;
  $("#modalBackdrop").classList.remove("hidden");
}

function closeModal() {
  $("#modalBackdrop").classList.add("hidden");
}

// CREAR Y EDITAR RUTINAS

function createRoutine(existing = null) {
  const r = existing || {
    name: "",
    description: "",
    type: "General",
    exercises: []
  };

  modal(
    existing ? "Editar rutina" : "Crear rutina",
    `
      <form id="routineForm">

        <div class="form-row">
          <label>Nombre de la rutina</label>
          <input
            name="name"
            required
            maxlength="40"
            value="${escapeHTML(r.name)}"
            placeholder="Ej. Cuerpo completo"
          >
        </div>

        <div class="form-row">
          <label>Descripción</label>
          <input
            name="description"
            maxlength="100"
            value="${escapeHTML(r.description || "")}"
            placeholder="Describe brevemente la rutina"
          >
        </div>

        <div class="form-row">
          <label>Enfoque</label>
          <select name="type">
            ${["General", "Fuerza", "Hipertrofia", "Híbrido", "Calistenia"]
              .map(x => `
                <option ${r.type === x ? "selected" : ""}>${x}</option>
              `).join("")}
          </select>
        </div>

        <div class="form-row">
          <label>Selecciona ejercicios</label>

          <div style="max-height:190px;overflow:auto;display:grid;gap:8px">
            ${data.exercises.map(e => `
              <label style="display:flex;gap:8px;align-items:center;font-size:11px">
                <input
                  type="checkbox"
                  name="exercise"
                  value="${e.id}"
                  ${r.exercises.some(x => x.id === e.id) ? "checked" : ""}
                >
                ${escapeHTML(e.name)}
                <span class="muted">· ${e.muscle}</span>
              </label>
            `).join("")}
          </div>
        </div>

        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" id="cancelModal">
            Cancelar
          </button>
          <button class="btn btn-primary">
            Guardar rutina
          </button>
        </div>

      </form>
    `
  );

  $("#cancelModal").onclick = closeModal;

  $("#routineForm").onsubmit = e => {
    e.preventDefault();

    const fd = new FormData(e.target);
    const ids = fd.getAll("exercise");

    const item = {
      id: existing?.id || "r" + Date.now(),
      name: fd.get("name").trim(),
      description: fd.get("description").trim(),
      type: fd.get("type"),

      exercises: ids.map(id => {
        const old = r.exercises.find(x => x.id === id);

        return old || {
          id,
          sets: 3,
          reps: 10
        };
      }),

      created: existing?.created || Date.now()
    };

    if (!item.exercises.length) {
      toast("Selecciona al menos un ejercicio.");
      return;
    }

    if (existing) {
      data.routines = data.routines.map(x =>
        x.id === existing.id ? item : x
      );
    } else {
      data.routines.push(item);
    }

    save();
    closeModal();
    renderRoutines();

    toast("Rutina guardada correctamente.");
  };
}

// ENTRENAMIENTO

function renderWorkoutOptions() {
  const sel = $("#workoutRoutine");

  sel.innerHTML = data.routines.map(r => `
    <option value="${r.id}">
      ${escapeHTML(r.name)}
    </option>
  `).join("") || `
    <option value="">Crea una rutina primero</option>
  `;
}

function startWorkout() {
  const routine = data.routines.find(
    r => r.id === $("#workoutRoutine").value
  );

  if (!routine) {
    toast("Primero crea una rutina.");
    navigate("routines");
    return;
  }

  activeSession = {
    routineId: routine.id,
    name: routine.name,
    type: $("#workoutType").value,
    start: Date.now(),

    items: routine.exercises.map(e => ({
      ...e,
      done: false,
      results: []
    }))
  };

  renderActiveWorkout();
  toast("Entrenamiento iniciado. ¡A tu ritmo!");
}

function renderActiveWorkout() {
  const box = $("#activeWorkout");

  if (!activeSession) {
    box.classList.add("hidden");
    return;
  }

  box.classList.remove("hidden");

  box.innerHTML = `
    <div class="panel-head">
      <div>
        <p class="eyebrow">SESIÓN EN CURSO</p>
        <h3>${escapeHTML(activeSession.name)}</h3>
      </div>
      <span class="pill pill-green">ACTIVA</span>
    </div>

    ${activeSession.items.map((it, i) => {
      const ex = getExercise(it.id);

      return `
        <div class="active-exercise">

          <div class="active-exercise-head">
            <strong>
              ${i + 1}. ${escapeHTML(ex?.name || "Ejercicio")}
            </strong>

            <span class="tag">
              ${it.results.filter(x => x.done).length}/${it.sets} series
            </span>
          </div>

          ${Array.from({ length: it.sets }, (_, n) => `
            <div class="set-row">
              <label>Serie ${n + 1}</label>

              <input
                type="number"
                min="0"
                placeholder="Reps"
                id="rep-${i}-${n}"
              >

              <input
                type="number"
                min="0"
                step=".5"
                placeholder="Peso"
                id="weight-${i}-${n}"
              >

              <button class="mini-btn" data-complete="${i}-${n}">
                ${it.results[n]?.done ? "✓" : "Completar"}
              </button>
            </div>
          `).join("")}

        </div>
      `;
    }).join("")}

    <button class="btn btn-primary full-btn" id="finishWorkout">
      Finalizar y guardar sesión
    </button>
  `;
}

function finishWorkout() {
  if (!activeSession) return;

  const elapsed = Math.max(
    1,
    Math.round((Date.now() - activeSession.start) / 60000)
  );

  data.sessions.unshift({
    id: "s" + Date.now(),
    name: activeSession.name,
    type: activeSession.type,
    date: todayISO(),
    minutes: elapsed,

    items: activeSession.items.map(i => ({
      id: i.id,
      results: i.results
    }))
  });

  activeSession = null;

  renderActiveWorkout();
  save();

  toast("Sesión guardada en tu historial.");
  renderProgress();
}

// TEMPORIZADOR

function timerFormat(s) {
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function updateTimer() {
  $("#timerDisplay").textContent = timerFormat(timerRemaining);
}

function stopTimer() {
  clearInterval(timerInterval);

  timerInterval = null;
  timerRunning = false;

  $("#timerStart").textContent = "Iniciar";
}

function startTimer() {
  if (timerRunning) {
    stopTimer();
    return;
  }

  timerRunning = true;
  $("#timerStart").textContent = "Pausar";

  timerInterval = setInterval(() => {
    timerRemaining--;
    updateTimer();

    if (timerRemaining <= 0) {
      stopTimer();

      timerRemaining = 0;
      updateTimer();

      toast("Tiempo de descanso terminado.");

      if ($("#soundToggle").checked) {
        try {
          const ctx = new (
            window.AudioContext || window.webkitAudioContext
          )();

          const osc = ctx.createOscillator();

          osc.connect(ctx.destination);
          osc.frequency.value = 660;

          osc.start();
          osc.stop(ctx.currentTime + .25);
        } catch (e) {
          console.warn("No se pudo reproducir la alerta", e);
        }
      }
    }
  }, 1000);
}

// PLANIFICACIÓN SEMANAL

function renderPlanner() {
  const today = new Date();
  const monday = new Date(today);

  monday.setDate(
    today.getDate() - ((today.getDay() + 6) % 7)
  );

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);

    return d.toISOString().slice(0, 10);
  });

  if (!days.includes(selectedDay)) {
    selectedDay = todayISO();
  }

  $("#weekStrip").innerHTML = days.map(d => `
    <button
      class="week-day ${d === selectedDay ? "active" : ""}"
      data-day="${d}"
    >
      ${dayNames[new Date(d + "T12:00:00").getDay()]}
      <strong>${d.slice(-2)}</strong>
    </button>
  `).join("");

  const list = data.plan.filter(p => p.date === selectedDay);

  $("#plannerList").innerHTML = list.length
    ? list.map(p => `
      <div class="planner-item">

        <div class="planner-date">
          ${p.kind === "Descanso" ? "☾" : "✣"}
        </div>

        <div class="planner-item-info">
          <strong>${escapeHTML(p.title)}</strong>
          <p>
            ${escapeHTML(p.kind)}
            ${p.time ? "· " + escapeHTML(p.time) : ""}
            ${p.done ? "· Completada" : ""}
          </p>
        </div>

        <button class="mini-btn" data-doneplan="${p.id}">
          ${p.done ? "Deshacer" : "Completar"}
        </button>

        <button class="mini-btn" data-delplan="${p.id}">
          ×
        </button>

      </div>
    `).join("")
    : `
      <div class="empty-state">
        No hay actividades para este día.
        Puedes agregar una actividad o marcarlo como descanso.
      </div>
    `;
}

function addPlan() {
  modal(
    "Añadir actividad",
    `
      <form id="planForm">

        <div class="form-row">
          <label>Actividad</label>
          <input
            name="title"
            required
            maxlength="45"
            placeholder="Ej. Rutina de cuerpo completo"
          >
        </div>

        <div class="form-row">
          <label>Tipo</label>
          <select name="kind">
            <option>Entrenamiento</option>
            <option>Cardio</option>
            <option>Movilidad</option>
            <option>Descanso</option>
          </select>
        </div>

        <div class="form-row">
          <label>Fecha</label>
          <input type="date" name="date" value="${selectedDay}" required>
        </div>

        <div class="form-row">
          <label>Hora (opcional)</label>
          <input type="time" name="time">
        </div>

        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" id="cancelModal">
            Cancelar
          </button>
          <button class="btn btn-primary">Guardar</button>
        </div>

      </form>
    `
  );

  $("#cancelModal").onclick = closeModal;

  $("#planForm").onsubmit = e => {
    e.preventDefault();

    const f = new FormData(e.target);

    data.plan.push({
      id: "p" + Date.now(),
      title: f.get("title"),
      kind: f.get("kind"),
      date: f.get("date"),
      time: f.get("time"),
      done: false
    });

    selectedDay = f.get("date");

    save();
    closeModal();
    renderPlanner();

    toast("Actividad añadida.");
  };
}

// BIBLIOTECA

function renderLibrary() {
  const q = ($("#exerciseSearch").value || "").toLowerCase();
  const m = $("#muscleFilter").value;
  const equip = $("#equipmentFilter").value;

  const list = data.exercises.filter(x =>
    (x.name + " " + x.muscle).toLowerCase().includes(q) &&
    (!m || x.muscle === m) &&
    (!equip || x.equipment === equip)
  );

  $("#exerciseGrid").innerHTML = list.length
    ? list.map(x => `
      <article class="exercise-card">

        <div class="exercise-visual">${x.symbol || "✣"}</div>

        <h3>${escapeHTML(x.name)}</h3>
        <p>${escapeHTML(x.description)}</p>

        <div class="exercise-tags">
          <span class="tag">${escapeHTML(x.muscle)}</span>
          <span class="tag">${escapeHTML(x.equipment)}</span>
          <span class="tag">${escapeHTML(x.level)}</span>
        </div>

        <button class="mini-btn" data-fav="${x.id}">
          ${x.favorite ? "★ Guardado" : "☆ Añadir a favoritos"}
        </button>

      </article>
    `).join("")
    : `
      <div class="empty-state">
        No encontramos ejercicios con esos filtros.
      </div>
    `;
}

// PROGRESO E HISTORIAL

function renderProgress() {
  renderDashboardStats();

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();

    d.setDate(d.getDate() - 6 + i);

    const iso = d.toISOString().slice(0, 10);

    return {
      iso,
      label: dayNames[d.getDay()],
      count: data.sessions.filter(s => s.date === iso).length
    };
  });

  const max = Math.max(1, ...last7.map(x => x.count));

  $("#activityChart").innerHTML = last7.map(x => `
    <div class="bar-col">
      <div
        class="bar"
        style="height:${Math.max(4, x.count / max * 125)}px"
        title="${x.count} sesiones"
      ></div>
      <small>${x.label}</small>
    </div>
  `).join("");

  $("#historyList").innerHTML = data.sessions.length
    ? data.sessions.slice(0, 10).map(s => `
      <div class="history-row">

        <div class="history-icon">✣</div>

        <div>
          <strong>${escapeHTML(s.name)}</strong>
          <small>${escapeHTML(s.type)} · ${s.minutes} min</small>
        </div>

        <time>${dateLabel(s.date)}</time>

      </div>
    `).join("")
    : `
      <div class="empty-state">
        Todavía no hay sesiones registradas.
        Cuando termines una, aparecerá aquí.
      </div>
    `;
}

// NUTRICIÓN Y AGUA

function renderNutrition() {
  const amount = Number(data.water[todayISO()] || 0);

  $("#waterTotal").textContent =
    amount.toLocaleString("es-CO");

  $("#waterProgress").style.width =
    Math.min(100, amount / 2000 * 100) + "%";

  const foods = data.foods[todayISO()] || [];

  $("#foodList").innerHTML = foods.length
    ? foods.map(f => `
      <div class="food-row">

        <div class="food-symbol">◌</div>

        <div>
          <strong>${escapeHTML(f.name)}</strong>
          <small>
            ${escapeHTML(f.amount)} · ${f.calories || 0} kcal registradas
          </small>
        </div>

        <button class="mini-btn" data-delfood="${f.id}">
          ×
        </button>

      </div>
    `).join("")
    : `
      <div class="empty-state">
        No has agregado alimentos hoy.
      </div>
    `;
}

function addFood() {
  modal(
    "Agregar alimento",
    `
      <form id="foodForm">

        <div class="form-row">
          <label>Alimento</label>
          <input name="name" required placeholder="Ej. Avena">
        </div>

        <div class="form-row">
          <label>Cantidad o porción</label>
          <input name="amount" required placeholder="Ej. 1 porción">
        </div>

        <div class="form-row">
          <label>Calorías (opcional)</label>
          <input name="calories" type="number" min="0" placeholder="0">
        </div>

        <div class="form-row">
          <label>Proteínas (g, opcional)</label>
          <input name="protein" type="number" min="0" placeholder="0">
        </div>

        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" id="cancelModal">
            Cancelar
          </button>
          <button class="btn btn-primary">Guardar</button>
        </div>

      </form>
    `
  );

  $("#cancelModal").onclick = closeModal;

  $("#foodForm").onsubmit = e => {
    e.preventDefault();

    const f = new FormData(e.target);

    data.foods[todayISO()] ??= [];

    data.foods[todayISO()].push({
      id: "f" + Date.now(),
      name: f.get("name"),
      amount: f.get("amount"),
      calories: f.get("calories"),
      protein: f.get("protein")
    });

    save();
    closeModal();
    renderNutrition();

    toast("Alimento registrado.");
  };
}

// PERFIL

function renderProfile() {
  const p = data.profile;

  $("#profileName").value = p.name || "";
  $("#profileLevel").value = p.level;
  $("#profileFocus").value = p.focus;
  $("#profileCardio").value = p.cardio;
  $("#profileGoal").value = p.goal;

  $("#profileDisplayName").textContent = p.name || "Usuario";

  $("#profileAvatar").textContent =
    (p.name || "U")[0].toUpperCase();
}

// INICIALIZACIÓN Y EVENTOS

function init() {
  applyTheme();
  setName();

  renderDashboard();
  renderRoutines();
  renderWorkoutOptions();
  renderPlanner();
  renderLibrary();
  renderProgress();
  renderNutrition();
  renderProfile();

  updateTimer();

  // Navegación
  $$("[data-page]").forEach(b => {
    b.addEventListener("click", () => navigate(b.dataset.page));
  });

  // Menú móvil
  $("#menuToggle").onclick = () => {
    $("#sidebar").classList.toggle("open");
  };

  // Tema
  $("#themeToggle").onclick = () => {
    data.theme = data.theme === "light" ? "dark" : "light";

    save();
    applyTheme();
  };

  $("#profileTheme").onclick = () => {
    $("#themeToggle").click();
  };

  // Rutinas
  $("#newRoutineBtn").onclick = () => createRoutine();

  $("#routineSearch").oninput = renderRoutines;

  $("#routineGrid").addEventListener("click", e => {
    const b = e.target.closest("button");

    if (!b) return;

    if (b.dataset.edit) {
      createRoutine(
        data.routines.find(r => r.id === b.dataset.edit)
      );
    }

    if (b.dataset.delete) {
      if (confirm("¿Eliminar esta rutina?")) {
        data.routines = data.routines.filter(
          r => r.id !== b.dataset.delete
        );

        save();
        renderRoutines();

        toast("Rutina eliminada.");
      }
    }

    if (b.dataset.start) {
      navigate("workout");
      $("#workoutRoutine").value = b.dataset.start;
    }
  });

  // Entrenamiento
  $("#startWorkoutBtn").onclick = startWorkout;

  $("#activeWorkout").addEventListener("click", e => {
    if (e.target.id === "finishWorkout") {
      finishWorkout();
      return;
    }

    const b = e.target.closest("[data-complete]");

    if (b && activeSession) {
      const [i, n] = b.dataset.complete.split("-").map(Number);

      const rep = Number(
        $("#rep-" + i + "-" + n).value || 0
      );

      const weight = Number(
        $("#weight-" + i + "-" + n).value || 0
      );

      activeSession.items[i].results[n] = {
        done: true,
        reps: rep,
        weight: weight
      };

      b.textContent = "✓";
      b.style.color = "var(--green)";

      timerRemaining = timerSeconds;
      updateTimer();

      if (timerRunning) stopTimer();

      toast("Serie registrada. Descansa si lo necesitas.");
    }
  });

  // Temporizador
  $("#timerStart").onclick = startTimer;

  $("#timerReset").onclick = () => {
    stopTimer();
    timerRemaining = timerSeconds;
    updateTimer();
  };

  $("#timerPlus").onclick = () => {
    timerRemaining += 30;
    timerSeconds += 30;
    updateTimer();
  };

  $("#timerMinus").onclick = () => {
    timerRemaining = Math.max(0, timerRemaining - 30);
    timerSeconds = Math.max(30, timerSeconds - 30);
    updateTimer();
  };

  // Planificación
  $("#addPlanBtn").onclick = addPlan;

  $("#weekStrip").addEventListener("click", e => {
    const b = e.target.closest("[data-day]");

    if (b) {
      selectedDay = b.dataset.day;
      renderPlanner();
    }
  });

  $("#plannerList").addEventListener("click", e => {
    const b = e.target.closest("button");

    if (!b) return;

    if (b.dataset.doneplan) {
      data.plan = data.plan.map(p =>
        p.id === b.dataset.doneplan
          ? { ...p, done: !p.done }
          : p
      );

      save();
      renderPlanner();
    }

    if (b.dataset.delplan) {
      data.plan = data.plan.filter(
        p => p.id !== b.dataset.delplan
      );

      save();
      renderPlanner();
    }
  });

  // Biblioteca
  $("#exerciseSearch").oninput = renderLibrary;
  $("#muscleFilter").onchange = renderLibrary;
  $("#equipmentFilter").onchange = renderLibrary;

  $("#exerciseGrid").addEventListener("click", e => {
    const b = e.target.closest("[data-fav]");

    if (!b) return;

    const x = data.exercises.find(
      x => x.id === b.dataset.fav
    );

    x.favorite = !x.favorite;

    save();
    renderLibrary();

    toast(
      x.favorite
        ? "Añadido a favoritos"
        : "Quitado de favoritos"
    );
  });

  // Nutrición
  $("#addFoodBtn").onclick = addFood;

  $("#foodList").addEventListener("click", e => {
    const b = e.target.closest("[data-delfood]");

    if (!b) return;

    data.foods[todayISO()] =
      (data.foods[todayISO()] || []).filter(
        f => f.id !== b.dataset.delfood
      );

    save();
    renderNutrition();
  });

  // Agua
  $$("[data-water]").forEach(b => {
    b.onclick = () => {
      data.water[todayISO()] =
        (data.water[todayISO()] || 0) +
        Number(b.dataset.water);

      save();
      renderNutrition();
    };
  });

  // Guardar perfil
  $("#profileForm").onsubmit = e => {
    e.preventDefault();

    data.profile = {
      name: $("#profileName").value.trim() || "Usuario",
      level: $("#profileLevel").value,
      focus: $("#profileFocus").value,
      cardio: $("#profileCardio").value,
      goal: $("#profileGoal").value
    };

    save();
    setName();
    renderProfile();

    toast("Perfil actualizado.");
  };

  // Restablecer datos
  $("#resetDataBtn").onclick = () => {
    if (confirm("Esto borrará los datos guardados en este navegador. ¿Continuar?")) {
      localStorage.removeItem(STORE);

      data = structuredClone(seed);

      save();
      applyTheme();
      navigate("dashboard");

      toast("Datos de demostración restaurados.");
    }
  };

  // Cerrar ventanas
  $("#modalClose").onclick = closeModal;

  $("#modalBackdrop").addEventListener("click", e => {
    if (e.target.id === "modalBackdrop") {
      closeModal();
    }
  });
}

document.addEventListener("DOMContentLoaded", init);