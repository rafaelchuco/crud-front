const DEFAULT_API_URL = "https://crud-rhcq.onrender.com";

const dom = {
  healthBtn: document.querySelector("#healthBtn"),
  loadBtn: document.querySelector("#loadBtn"),
  statusBox: document.querySelector("#statusBox"),
  userForm: document.querySelector("#userForm"),
  userId: document.querySelector("#userId"),
  nombre: document.querySelector("#nombre"),
  email: document.querySelector("#email"),
  telefono: document.querySelector("#telefono"),
  direccion: document.querySelector("#direccion"),
  activo: document.querySelector("#activo"),
  submitBtn: document.querySelector("#submitBtn"),
  formTitle: document.querySelector("#formTitle"),
  cancelEditBtn: document.querySelector("#cancelEditBtn"),
  usersContainer: document.querySelector("#usersContainer"),
  countBadge: document.querySelector("#countBadge"),
  userRowTemplate: document.querySelector("#userRowTemplate")
};

let users = [];

function getApiBaseUrl() {
  return DEFAULT_API_URL;
}

function setLoading(button, loadingText) {
  const initialText = button.textContent;
  button.disabled = true;
  button.textContent = loadingText;
  return () => {
    button.disabled = false;
    button.textContent = initialText;
  };
}

function setStatus(message, type = "") {
  dom.statusBox.textContent = message;
  dom.statusBox.classList.remove("ok", "error");
  if (type) dom.statusBox.classList.add(type);
}

function toDateString(value) {
  if (!value) return "Sin fecha";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Fecha invalida" : date.toLocaleString("es-PE");
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validateTelefono(telefono) {
  return /^\+?[0-9\s-]{7,20}$/.test(telefono);
}

async function apiFetch(path, options = {}) {
  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}${path}`;

  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });

  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const data = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const message =
      (typeof data === "object" && data?.message) ||
      (typeof data === "string" && data) ||
      `Error HTTP ${response.status}`;
    throw new Error(message);
  }

  return data;
}

function unwrapPayload(data) {
  if (data && typeof data === "object" && "data" in data) {
    return data.data;
  }
  return data;
}

function getMessage(data, fallback) {
  if (!data || typeof data !== "object") return fallback;
  if (typeof data.message === "string" && data.message.trim()) return data.message;
  if (data.data && typeof data.data === "object") {
    const nestedMessage = data.data.message;
    if (typeof nestedMessage === "string" && nestedMessage.trim()) return nestedMessage;
  }
  return fallback;
}

function setEditMode(user = null) {
  if (!user) {
    dom.userForm.reset();
    dom.userId.value = "";
    dom.formTitle.textContent = "Crear usuario";
    dom.submitBtn.textContent = "Guardar usuario";
    dom.cancelEditBtn.classList.add("hidden");
    return;
  }

  dom.userId.value = user.id;
  dom.nombre.value = user.nombre || "";
  dom.email.value = user.email || "";
  dom.telefono.value = user.telefono || "";
  dom.direccion.value = user.direccion || "";
  dom.activo.checked = user.activo !== false;
  dom.formTitle.textContent = "Editar usuario";
  dom.submitBtn.textContent = "Actualizar usuario";
  dom.cancelEditBtn.classList.remove("hidden");
}

function renderUsers() {
  dom.usersContainer.innerHTML = "";
  dom.countBadge.textContent = `${users.length} registros`;

  if (users.length === 0) {
    dom.usersContainer.innerHTML = '<p class="empty">No hay usuarios registrados.</p>';
    return;
  }

  const fragment = document.createDocumentFragment();

  users.forEach((user) => {
    const node = dom.userRowTemplate.content.cloneNode(true);
    node.querySelector(".name").textContent = user.nombre || "Sin nombre";
    node.querySelector(".email").textContent = user.email || "Sin email";
    node.querySelector(".phone").textContent = `Telefono: ${user.telefono || "Sin telefono"}`;
    node.querySelector(".address").textContent = `Direccion: ${user.direccion || "Sin direccion"}`;
    node.querySelector(".active").textContent = user.activo ? "Estado: Activo" : "Estado: Inactivo";
    node.querySelector(".meta").textContent = `ID: ${user.id} | Creado: ${toDateString(user.created_at)}`;

    node.querySelector(".edit-btn").addEventListener("click", () => {
      setEditMode(user);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    node.querySelector(".delete-btn").addEventListener("click", async () => {
      const confirmed = window.confirm(`Eliminar a ${user.nombre}?`);
      if (!confirmed) return;

      try {
        await apiFetch(`/usuarios/${user.id}`, { method: "DELETE" });
        users = users.filter((item) => item.id !== user.id);
        renderUsers();
        if (dom.userId.value === user.id) setEditMode(null);
        setStatus("Usuario eliminado correctamente.", "ok");
      } catch (error) {
        setStatus(`No se pudo eliminar: ${error.message}`, "error");
      }
    });

    fragment.appendChild(node);
  });

  dom.usersContainer.appendChild(fragment);
}

async function loadUsers() {
  const restore = setLoading(dom.loadBtn, "Cargando...");
  try {
    const data = await apiFetch("/usuarios", { method: "GET" });
    const payload = unwrapPayload(data);
    users = Array.isArray(payload) ? payload : [];
    renderUsers();
    setStatus(`Listado cargado correctamente. (${users.length})`, "ok");
  } catch (error) {
    setStatus(`Error al cargar usuarios: ${error.message}`, "error");
  } finally {
    restore();
  }
}

async function checkHealth() {
  const restore = setLoading(dom.healthBtn, "Probando...");
  try {
    const data = await apiFetch("/", { method: "GET" });
    const message = getMessage(data, "API activa");
    setStatus(`Health check OK: ${message}`, "ok");
  } catch (error) {
    setStatus(`Health check fallo: ${error.message}`, "error");
  } finally {
    restore();
  }
}

async function onSubmitForm(event) {
  event.preventDefault();

  const id = dom.userId.value.trim();
  const nombre = dom.nombre.value.trim();
  const email = dom.email.value.trim().toLowerCase();
  const telefono = dom.telefono.value.trim();
  const direccion = dom.direccion.value.trim();
  const activo = dom.activo.checked;

  if (!nombre) {
    setStatus("El nombre es obligatorio.", "error");
    return;
  }

  if (!email || !validateEmail(email)) {
    setStatus("Debes ingresar un email valido.", "error");
    return;
  }

  if (!telefono || !validateTelefono(telefono)) {
    setStatus("Debes ingresar un telefono valido.", "error");
    return;
  }

  if (!direccion) {
    setStatus("La direccion es obligatoria.", "error");
    return;
  }

  const payload = { nombre, email, telefono, direccion, activo };
  const isEditing = Boolean(id);

  const restore = setLoading(dom.submitBtn, isEditing ? "Actualizando..." : "Creando...");
  try {
    if (isEditing) {
      await apiFetch(`/usuarios/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
      setStatus("Usuario actualizado correctamente.", "ok");
    } else {
      await apiFetch("/usuarios", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      setStatus("Usuario creado correctamente.", "ok");
    }

    setEditMode(null);
    await loadUsers();
  } catch (error) {
    setStatus(`No se pudo guardar: ${error.message}`, "error");
  } finally {
    restore();
  }
}

function bootstrap() {
  dom.healthBtn.addEventListener("click", checkHealth);
  dom.loadBtn.addEventListener("click", loadUsers);
  dom.userForm.addEventListener("submit", onSubmitForm);
  dom.cancelEditBtn.addEventListener("click", () => setEditMode(null));

  setStatus("Conectado a la API por defecto. Presiona Cargar usuarios.");
}

bootstrap();
