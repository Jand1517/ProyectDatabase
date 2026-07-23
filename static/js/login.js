// ------------------ login.js: Login controller ------------------

function togglePasswordVisibility() {
    const passInput = document.getElementById('password');
    const icon = document.getElementById('password-toggle-icon');
    if (passInput.type === 'password') {
        passInput.type = 'text';
        icon.innerText = 'visibility_off';
    } else {
        passInput.type = 'password';
        icon.innerText = 'visibility';
    }
}

async function handleLoginSubmit(event) {
    event.preventDefault();

    const btn = document.getElementById('login-submit-btn');
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();

    btn.innerHTML = '<span class="material-symbols-outlined animate-spin">progress_activity</span> Iniciando...';
    btn.disabled = true;

    try {
        if (!window.pywebview || !window.pywebview.api) {
            showToast('No hay conexión con el backend. Ejecuta la app con python app_webview.py', 'error');
            btn.innerHTML = 'Entrar <span class="material-symbols-outlined">arrow_forward</span>';
            btn.disabled = false;
            return;
        }

        const respuesta = await window.pywebview.api.iniciar_sesion(username, password);

        if (respuesta.ok) {
            showToast(respuesta.mensaje, 'success');

            state.currentUser = respuesta.usuario || username;

            const profileNameTexts = document.querySelectorAll('.profile-name-text');
            profileNameTexts.forEach(t => t.innerText = state.currentUser);

            document.getElementById('username-display').innerText = state.currentUser;

            cargarAvatarSidebar();

            btn.innerHTML = 'Entrar <span class="material-symbols-outlined">arrow_forward</span>';
            btn.disabled = false;

            document.getElementById('modal-fondo-inicial').classList.remove('hidden');
            showToast(`¡Bienvenido de nuevo, ${state.currentUser}!`, 'success');

        } else {
            showToast(respuesta.mensaje, 'error');
            btn.innerHTML = 'Entrar <span class="material-symbols-outlined">arrow_forward</span>';
            btn.disabled = false;
        }

    } catch (error) {
        console.error("Error conectando con Python:", error);
        showToast('Error al conectar con el backend', 'error');
        btn.innerHTML = 'Entrar <span class="material-symbols-outlined">arrow_forward</span>';
        btn.disabled = false;
    }
}
