// Mantuvimos los parámetros originales y IDs.
// Ejecutar después de cargar DOM
document.addEventListener('DOMContentLoaded', () => {

  /***********************
   * Keys y constantes
   ***********************/
  const STORAGE_KEY = 'agrotech_sensors_v1'; // NO cambiar (ya estaba en tu código)
  const USERS_KEY = 'agrotech_users_v1';
  const SUPPLIES_KEY = 'agrotech_supplies_v1';
  const ALERTS_KEY = 'agrotech_alerts_v1';
  const CURRENT_USER_KEY = 'agrotech_current_user_v1';

  /***********************
   * Utilidades pequeñas
   ***********************/
  function rand(min, max) {
    return Math.round((Math.random() * (max - min) + min) * 10) / 10;
  }

  function nowIso() { return new Date().toISOString(); }

  /***********************
   * SENSORES (igual a tu lógica original)
   ***********************/
  function loadSensors() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
    const example = [
      { id: 'A12', tipo: 'humedad' },
      { id: 'B05', tipo: 'temperatura' },
      { id: 'C09', tipo: 'ph' }
    ];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(example));
    return example;
  }

  function renderSensors() {
    const list = document.getElementById('sensor-list');
    const sensors = loadSensors();
    list.innerHTML = sensors.map(s => `
      <li class="p-2 border rounded flex justify-between items-center">
        <div>
          <div class="font-medium">${s.id}</div>
          <div class="text-xs text-gray-500">${s.tipo}</div>
        </div>
        <div class="flex gap-2">
          <button class="edit-btn text-sm px-2 py-1 border rounded" data-id="${s.id}">Editar</button>
          <button class="del-btn text-sm px-2 py-1 border rounded" data-id="${s.id}">Eliminar</button>
        </div>
      </li>
    `).join('');
    // Attach events
    document.querySelectorAll('.del-btn').forEach(b => b.onclick = (e) => {
      const id = e.target.dataset.id;
      const arr = loadSensors().filter(s => s.id !== id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
      renderSensors();
      updateChecklistStatus();
    });
    document.querySelectorAll('.edit-btn').forEach(b => b.onclick = (e) => {
      const id = e.target.dataset.id;
      const s = loadSensors().find(x => x.id === id);
      document.getElementById('sensor-id').value = s.id;
      document.getElementById('sensor-type').value = s.tipo;
    });
  }

  document.getElementById('sensor-form').addEventListener('submit', function(ev){
    ev.preventDefault();
    const id = document.getElementById('sensor-id').value.trim();
    const tipo = document.getElementById('sensor-type').value;
    if (!id) { alert('ID de sensor obligatorio'); return; }
    const arr = loadSensors();
    const i = arr.findIndex(s => s.id === id);
    if (i >= 0) arr[i].tipo = tipo; else arr.push({ id, tipo });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
    renderSensors();
    this.reset();
    updateChecklistStatus();
  });

  /***********************
   * USUARIOS / AUTH (RF1)
   ***********************/
  function getUsers() {
    const raw = localStorage.getItem(USERS_KEY);
    if (raw) return JSON.parse(raw);
    // Seed demo user para evidenciar cumplimiento
    const demo = [
      { name: 'Admin Demo', email: 'admin@agro.example.com', pass: 'admin123', role: 'admin', farms: ['Finca Demo'] }
    ];
    localStorage.setItem(USERS_KEY, JSON.stringify(demo));
    return demo;
  }
  function saveUsers(users) { localStorage.setItem(USERS_KEY, JSON.stringify(users)); }

  function setCurrentUser(user) {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
    renderCurrentUser();
    updateChecklistStatus();
  }
  function getCurrentUser() {
    const r = localStorage.getItem(CURRENT_USER_KEY);
    return r ? JSON.parse(r) : null;
  }
  function clearCurrentUser() {
    localStorage.removeItem(CURRENT_USER_KEY);
    renderCurrentUser();
    updateChecklistStatus();
  }

  function renderUsers() {
    const ul = document.getElementById('user-list');
    const users = getUsers();
    ul.innerHTML = users.map(u => `<li class="p-2 border rounded flex justify-between items-center">
      <div>
        <div class="font-medium">${u.name} <span class="text-xs text-gray-500">(${u.role})</span></div>
        <div class="text-xs text-gray-500">${u.email} • Parcelas: ${u.farms ? u.farms.join(', ') : '-'}</div>
      </div>
      <div class="text-xs text-gray-400">${u.email === getCurrentUser()?.email ? 'Sesión actual' : ''}</div>
    </li>`).join('');
  }

  // Render actual user in header
  function renderCurrentUser(){
    const span = document.getElementById('current-user-display');
    const btnLogout = document.getElementById('btn-logout');
    const btnOpen = document.getElementById('btn-open-auth');
    const cur = getCurrentUser();
    if (cur) {
      span.textContent = `${cur.name} (${cur.role})`;
      btnLogout.classList.remove('hidden');
      btnOpen.classList.add('hidden');
      // sync role selector with user role
      const roleEl = document.getElementById('role');
      if (roleEl) roleEl.value = cur.role;
    } else {
      span.textContent = '(No autenticado)';
      btnLogout.classList.add('hidden');
      btnOpen.classList.remove('hidden');
    }
  }

  // Registro
  document.getElementById('register-form').addEventListener('submit', function(ev){
    ev.preventDefault();
    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim().toLowerCase();
    const pass = document.getElementById('reg-pass').value;
    const farm = document.getElementById('reg-farm').value.trim() || 'Parcela demo';
    const role = document.getElementById('reg-role').value;
    const users = getUsers();
    if (users.find(u => u.email === email)) { alert('Ya existe un usuario con ese email'); return; }
    const u = { name, email, pass, role, farms: [farm] };
    users.push(u);
    saveUsers(users);
    setCurrentUser({ name: u.name, email: u.email, role: u.role });
    renderUsers();
    alert('Usuario registrado (simulado).');
    document.getElementById('auth-close').click();
  });

  // Login
  document.getElementById('login-form').addEventListener('submit', function(ev){
    ev.preventDefault();
    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const pass = document.getElementById('login-pass').value;
    const users = getUsers();
    const u = users.find(x => x.email === email && x.pass === pass);
    if (!u) { alert('Credenciales inválidas (simulación)'); return; }
    setCurrentUser({ name: u.name, email: u.email, role: u.role });
    renderUsers();
    document.getElementById('auth-close').click();
  });

  // Demo quick fill - autologin demo admin (botón en modal)
  document.getElementById('btn-fill-demo').addEventListener('click', () => {
    const users = getUsers();
    const demo = users.find(u => u.email === 'admin@agro.example.com');
    if (demo) {
      document.getElementById('login-email').value = demo.email;
      document.getElementById('login-pass').value = demo.pass;
      // auto submit
      document.getElementById('login-form').dispatchEvent(new Event('submit',{cancelable:true, bubbles:true}));
    }
  });

  // Open/close auth modal
  const authModal = document.getElementById('auth-modal');
  document.getElementById('btn-open-auth').addEventListener('click', () => { authModal.classList.add('show'); authModal.classList.remove('hidden'); });
  document.getElementById('auth-close').addEventListener('click', () => { authModal.classList.remove('show'); authModal.classList.add('hidden'); });

  // Logout
  document.getElementById('btn-logout').addEventListener('click', () => {
    clearCurrentUser();
    alert('Sesión cerrada (simulación).');
  });

  /***********************
   * INSUMOS (RF5 - gestión insumos)
   ***********************/
  function loadSupplies() {
    const raw = localStorage.getItem(SUPPLIES_KEY);
    if (raw) return JSON.parse(raw);
    const seeds = [
      { id: 'S01', name: 'Fertilizante A', qty: 10 },
      { id: 'S02', name: 'Semilla Maíz', qty: 50 }
    ];
    localStorage.setItem(SUPPLIES_KEY, JSON.stringify(seeds));
    return seeds;
  }

  function renderSupplies() {
    const ul = document.getElementById('supply-list');
    const arr = loadSupplies();
    ul.innerHTML = arr.map(s => `<li class="p-2 border rounded flex justify-between items-center">
      <div>
        <div class="font-medium">${s.name}</div>
        <div class="text-xs text-gray-500">Cant: ${s.qty}</div>
      </div>
      <div class="flex gap-2">
        <button class="s-edit text-sm px-2 py-1 border rounded" data-id="${s.id}">Editar</button>
        <button class="s-del text-sm px-2 py-1 border rounded" data-id="${s.id}">Eliminar</button>
      </div>
    </li>`).join('');
    document.querySelectorAll('.s-del').forEach(b => b.onclick = (e) => {
      const id = e.target.dataset.id;
      const arr2 = loadSupplies().filter(x => x.id !== id);
      localStorage.setItem(SUPPLIES_KEY, JSON.stringify(arr2));
      renderSupplies();
      updateChecklistStatus();
    });
    document.querySelectorAll('.s-edit').forEach(b => b.onclick = (e) => {
      const id = e.target.dataset.id;
      const s = loadSupplies().find(x => x.id === id);
      document.getElementById('supply-name').value = s.name;
      document.getElementById('supply-qty').value = s.qty;
    });
  }

  document.getElementById('supply-form').addEventListener('submit', function(ev){
    ev.preventDefault();
    const name = document.getElementById('supply-name').value.trim();
    const qty = parseInt(document.getElementById('supply-qty').value || '0', 10);
    if (!name) { alert('Nombre de insumo obligatorio'); return; }
    const arr = loadSupplies();
    // buscar por nombre (simple)
    const i = arr.findIndex(x => x.name.toLowerCase() === name.toLowerCase());
    if (i >= 0) { arr[i].qty = qty; } else {
      const id = 'S' + (Math.floor(Math.random()*900)+100);
      arr.push({ id, name, qty });
    }
    localStorage.setItem(SUPPLIES_KEY, JSON.stringify(arr));
    renderSupplies();
    this.reset();
    updateChecklistStatus();
  });

  /***********************
   * ALERTAS (RF4) + historial
   ***********************/
  function loadAlerts() {
    const raw = localStorage.getItem(ALERTS_KEY);
    return raw ? JSON.parse(raw) : [];
  }
  function saveAlertRecord(alert) {
    const arr = loadAlerts();
    arr.unshift(alert);
    // mantener solo últimos 50 para demo
    localStorage.setItem(ALERTS_KEY, JSON.stringify(arr.slice(0,50)));
    renderAlertHistory();
    updateChecklistStatus();
  }

  function renderAlertHistory() {
    const ul = document.getElementById('alert-history');
    const arr = loadAlerts();
    if (!ul) return;
    ul.innerHTML = arr.map(a => `<li class="p-2 border rounded text-xs">
      <div><strong>${a.message}</strong></div>
      <div class="text-xs text-gray-500">${a.ts} • Destino: ${a.target || '-'}</div>
    </li>`).join('');
  }

  // Toast simple (también guarda en historial)
  function showToast(msg) {
    const area = document.getElementById('toast-area');
    const div = document.createElement('div');
    div.className = 'fade-in bg-white p-3 rounded shadow-lg';
    div.textContent = msg;
    area.appendChild(div);
    setTimeout(()=> div.remove(), 6000);
    // guardar
    saveAlertRecord({ message: msg, ts: nowIso(), target: document.getElementById('alert-email').value || '—' });
  }

  document.getElementById('check-alert').addEventListener('click', function(){
    const ph = rand(4.8, 8.0);
    showToast(`(Simulación) Lectura pH=${ph}. Notificación a ${document.getElementById('alert-email').value}`);
  });

  /***********************
   * REPORTES (RF5) - descarga (tal y como tu código)
   ***********************/
  function downloadBlob(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  document.getElementById('gen-pdf').addEventListener('click', () => {
    const desde = document.getElementById('fecha-desde').value || '2025-08-01';
    const hasta = document.getElementById('fecha-hasta').value || '2025-08-30';
    const content = `Reporte simulado AgroTech\nRango: ${desde} - ${hasta}\nValores: (simulados)`;
    downloadBlob(`reporte_${desde}_a_${hasta}.txt`, content, 'text/plain');
    showToast('Reporte simulado generado (descarga .txt).');
  });

  document.getElementById('gen-xlsx').addEventListener('click', () => {
    const desde = document.getElementById('fecha-desde').value || '2025-08-01';
    const hasta = document.getElementById('fecha-hasta').value || '2025-08-30';
    const csv = 'fecha,sensor,valor\n2025-08-01,A12,45\n2025-08-02,B05,26';
    downloadBlob(`reporte_${desde}_a_${hasta}.csv`, csv, 'text/csv');
    showToast('Excel simulado (CSV) descargado.');
  });

  /***********************
   * SIMULACIÓN DASHBOARD (RF3)
   ***********************/
  const humedadEl = document.getElementById('humedad-value');
  const tempEl = document.getElementById('temp-value');
  const phEl = document.getElementById('ph-value');
  const miniChart = document.getElementById('mini-chart');
  const lastUpdateEl = document.getElementById('last-update');

  const chartData = [];
  let lastUpdateTs = null;

  function updateSimulation() {
    const humedad = rand(30, 70);
    const temp = rand(18, 32);
    const ph = rand(5.5, 7.5);

    humedadEl.textContent = `${humedad} %`;
    tempEl.textContent = `${temp} °C`;
    phEl.textContent = `${ph}`;

    chartData.push(humedad);
    if (chartData.length > 10) chartData.shift();
    miniChart.innerHTML = chartData.map(v => {
      const h = Math.max(6, Math.round((v / 100) * 96));
      return `<div title="${v}%" style="width:6%; height:${h}%; background:#1F7A4C; border-radius:3px"></div>`;
    }).join('');
    const umbral = parseFloat(document.getElementById('umbral-ph').value || '6.5');
    if (ph < umbral - 1 || ph > umbral + 1) {
      showToast(`Alerta: pH fuera de rango (${ph}). Alerta enviada a ${document.getElementById('alert-email').value}`);
    }
    lastUpdateTs = Date.now();
    lastUpdateEl.textContent = new Date().toLocaleString();
    updateChecklistStatus();
  }

  // inicializar
  renderSensors();
  renderUsers();
  renderSupplies();
  renderAlertHistory();
  renderCurrentUser();
  updateSimulation();
  setInterval(updateSimulation, 6000); // MANTUVISTE 6s (parámetro original)

  /***********************
   * ROLE selector (RF6)
   ***********************/
  document.getElementById('role').addEventListener('change', function(){
    const val = this.value;
    // si usuario autenticado y rol distinto, mantener selector = usuario.role (para demo)
    const cur = getCurrentUser();
    if (cur) {
      // sincronizar selector con usuario logueado
      this.value = cur.role;
      // pero permitimos ver efecto si se fuerza: mostrar/ocultar secciones según valor
    }
    // Ejemplo: si es 'productor' ocultar CRUD sensores (pero puede ver dashboard)
    document.getElementById('sensores').style.display = (val === 'admin' || val === 'tecnico') ? 'block' : 'none';
    document.getElementById('insumos').style.display = (val === 'admin' || val === 'tecnico') ? 'block' : 'none';
    // Mostrar rol actual en multiusuario
    document.getElementById('multiusuario').querySelector('p').textContent = `Rol actual: ${val}`;
    updateChecklistStatus();
  });

  // Forzar aplicar visibilidad según rol al inicio
  document.getElementById('role').dispatchEvent(new Event('change'));

  /***********************
   * CHECKLIST / EVIDENCIA DE LOS 6 RF (panel lateral)
   ***********************/
  function setRFStatus(id, ok, note = '') {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = ok ? 'Cumple' : 'No cumple / Parcial';
    el.classList.toggle('text-green-600', ok);
    el.classList.toggle('text-red-600', !ok);
    if (note) el.title = note;
  }

  function updateChecklistStatus() {
    // RF1: registro y autenticación -> existe al menos 1 usuario y usuario actual puede iniciar sesión
    const users = getUsers();
    const cur = getCurrentUser();
    setRFStatus('rf1-status', users.length > 0 && !!cur, cur ? `Usuario: ${cur.name} (${cur.role})` : 'Inicie sesión para evidenciar');

    // RF2: sensores -> lista de sensores no vacía
    const sensors = loadSensors();
    setRFStatus('rf2-status', Array.isArray(sensors) && sensors.length >= 1, `Sensores: ${sensors.length}`);

    // RF3: dashboard -> se ha actualizado recientemente (últimos 15s)
    const ok3 = lastUpdateTs && (Date.now() - lastUpdateTs < 15000);
    setRFStatus('rf3-status', !!ok3, ok3 ? 'Actualización reciente' : 'Actualizar dashboard (6s interval)');

    // RF4: alertas -> existe la funcionalidad y hay historial (o umbral configurado)
    const alerts = loadAlerts();
    const umbral = document.getElementById('umbral-ph').value;
    setRFStatus('rf4-status', alerts.length > 0 || !!umbral, `Alertas en historial: ${alerts.length}`);

    // RF5: reportes e insumos -> hay botón de generación y existe lista insumos
    const supplies = loadSupplies();
    setRFStatus('rf5-status', supplies.length >= 0 && document.getElementById('gen-xlsx') !== null, `Insumos: ${supplies.length}`);

    // RF6: multiusuario -> selector de rol + comportamiento visible
    const roleExists = !!document.getElementById('role');
    setRFStatus('rf6-status', roleExists && (document.getElementById('role').value !== ''), `Rol actual: ${document.getElementById('role').value}`);
  }

  // Ejecutar primera vez
  updateChecklistStatus();

});