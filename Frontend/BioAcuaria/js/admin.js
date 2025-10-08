import { apiRequest } from "../js/main.js";

// Protección: solo Admin
const user = JSON.parse(localStorage.getItem("user"));
if (!user || user.role !== "Admin") window.location.href = "../index.html";

const baseURL = "http://localhost:3000/api/admin";

// Referencias modales
const userModal = document.getElementById("userModal");
const groupModal = document.getElementById("groupModal");
const openUserFormBtn = document.getElementById("openUserFormBtn");
const openGroupFormBtn = document.getElementById("openGroupFormBtn");
const closeUserModal = document.getElementById("closeUserModal");
const closeGroupModal = document.getElementById("closeGroupModal");

// Abrir/Cerrar modales
openUserFormBtn.onclick = () => userModal.classList.add("show");
closeUserModal.onclick = () => userModal.classList.remove("show");
openGroupFormBtn.onclick = () => groupModal.classList.add("show");
closeGroupModal.onclick = () => groupModal.classList.remove("show");

// Logout
document.getElementById("logoutBtn").onclick = () => {
  localStorage.clear();
  window.location.href = "../screens/login.html";
};

// Cargar datos inicial
window.addEventListener("DOMContentLoaded", async () => {
  await loadUsers();
  await loadGroups();
});

// ===== Usuarios =====
async function loadUsers() {
  try {
    const res = await fetch(`${baseURL}/listar-usuarios`);
    const data = await res.json();
    const tbody = document.querySelector("#usersTable tbody");
    tbody.innerHTML = "";
    data.forEach(u => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${u.name}</td>
        <td>${u.email}</td>
        <td>${u.role}</td>
        <td>${u.createdAt ? new Date(u.createdAt._seconds * 1000).toLocaleDateString() : ""}</td>
      `;
      tbody.appendChild(tr);
    });
  } catch(err) { console.error(err); }
}

document.getElementById("userForm").addEventListener("submit", async e => {
  e.preventDefault();
  const name = document.getElementById("name").value;
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const role = document.getElementById("role").value;

  const res = await apiRequest("admin/create-user", "POST", { name, email, password, role });
  alert(res.message || "Usuario creado");
  userModal.classList.remove("show");
  e.target.reset();
  loadUsers();
});

// ===== Grupos =====
async function loadGroups() {
  try {
    const res = await fetch(`${baseURL}/listar-grupos`);
    const data = await res.json();
    const tbody = document.querySelector("#groupsTable tbody");
    tbody.innerHTML = "";
    data.forEach(g => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${g.nombre}</td>
        <td>${g.descripcion}</td>
        <td>${g.nombreMaestro || "-"}</td>
        <td>${g.correoMaestro || "-"}</td>
      `;
      tbody.appendChild(tr);
    });
  } catch(err) { console.error(err); }
}

document.getElementById("groupForm").addEventListener("submit", async e => {
  e.preventDefault();
  const nombre = document.getElementById("nombreGrupo").value;
  const descripcion = document.getElementById("descripcionGrupo").value;

  const res = await apiRequest("admin/crear-grupo", "POST", { nombre, descripcion });
  alert(res.message || "Grupo creado");
  groupModal.classList.remove("show");
  e.target.reset();
  loadGroups();
});
