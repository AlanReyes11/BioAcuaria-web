import { apiRequest } from "./main.js";

const overlay = document.getElementById('overlay');
const toggleBtn = document.getElementById('toggleBtn');
const overlayTitle = document.getElementById('overlay-title');
const overlayText = document.getElementById('overlay-text');

let onLogin = true;

// Animación registro/login
toggleBtn.addEventListener('click', () => {
  if (onLogin) {
    overlay.classList.add('move-right');
    overlayTitle.textContent = "¡Hola, explorador!";
    overlayText.textContent = "¿Aún no tienes cuenta? Regístrate para unirte.";
    toggleBtn.textContent = "Registrarse";
  } else {
    overlay.classList.remove('move-right');
    overlayTitle.textContent = "¡Bienvenido de nuevo!";
    overlayText.textContent = "Si ya tienes una cuenta, inicia sesión aquí.";
    toggleBtn.textContent = "Iniciar Sesión";
  }
  onLogin = !onLogin;
});

// Manejo de submit
const forms = document.querySelectorAll('.form-panel form');
forms.forEach(form => {
  form.addEventListener('submit', async e => {
    e.preventDefault();

    const inputs = form.querySelectorAll('input');
    const data = {};
    inputs.forEach(input => {
      if (input.type === 'text') data.name = input.value;
      if (input.type === 'email') data.email = input.value;
      if (input.type === 'password') data.password = input.value;
    });

    const isLogin = form.querySelector('h1').textContent.includes("Iniciar");

    try {
      if (isLogin) {
        // 🔹 Login usando backend
        const result = await apiRequest("auth/login", "POST", data);

        alert(result.message);

        if (result.message === "Login exitoso") {
          localStorage.setItem("user", JSON.stringify(result));
          window.location.href = "../index.html";
        }
      } else {
        // 🔹 Registro usando backend
        const result = await apiRequest("auth/register", "POST", data);

        alert(result.message);

        if (result.message === "Usuario registrado correctamente") {
          toggleBtn.click(); // cambiar automáticamente al login
        }
      }
    } catch (err) {
      console.error(err);
      alert("Error: " + (err.message || err));
    }
  });
});
