// ------------------ settings.js: Ajustes ------------------

async function renderSettingsPanel() {
    document.getElementById('pay-method-cash').checked = state.settings.payments.cash;
    document.getElementById('pay-method-card').checked = state.settings.payments.card;

    document.querySelectorAll('.toggle-checkbox').forEach(chk => {
        const label = chk.nextElementSibling;
        const dot = label.querySelector('.toggle-dot');
        if (chk.checked) {
            label.classList.add('bg-primary');
            label.classList.remove('bg-outline-variant/50');
            dot.style.transform = 'translateX(100%)';
        } else {
            label.classList.remove('bg-primary');
            label.classList.add('bg-outline-variant/50');
            dot.style.transform = 'translateX(0)';
        }
    });

    try {
        const perfil = await window.pywebview.api.obtener_perfil(state.currentUser);
        if (perfil) {
            document.getElementById('settings-profile-name').innerText = `${perfil.nombre} ${perfil.apellido}`;
            
            const avatarImg = document.getElementById('settings-avatar-img');
            const avatarIcon = document.getElementById('settings-avatar-icon');
            
            if (perfil.avatar) {
                avatarImg.src = 'data:image/png;base64,' + perfil.avatar;
                avatarImg.classList.remove('hidden');
                avatarIcon.classList.add('hidden');
            } else {
                avatarImg.classList.add('hidden');
                avatarIcon.classList.remove('hidden');
            }
        }
    } catch (error) {
        console.error("Error cargando perfil:", error);
    }

    renderStaffList();
    cargarUsuarios();
}

async function cargarAvatarSidebar() {
    try {
        const perfil = await window.pywebview.api.obtener_perfil(state.currentUser);
        if (perfil && perfil.avatar) {
            const avatarImg = document.getElementById('avatar-display');
            const avatarIcon = document.getElementById('avatar-display-icon');
            avatarImg.src = 'data:image/png;base64,' + perfil.avatar;
            avatarImg.classList.remove('hidden');
            avatarIcon.classList.add('hidden');
        }
    } catch (error) {
        console.error("Error cargando avatar sidebar:", error);
    }
}

async function cambiarAvatar() {
    try {
        const ruta = await window.pywebview.api.seleccionar_avatar();
        if (ruta) {
            const resultado = await window.pywebview.api.guardar_avatar(state.currentUser, ruta);
            if (resultado) {
                showToast('Avatar actualizado.', 'success');
                renderSettingsPanel();
                cargarAvatarSidebar();
            }
        }
    } catch (error) {
        console.error("Error cambiando avatar:", error);
        showToast('Error al cambiar avatar.', 'error');
    }
}

function togglePaymentMethod(methodName) {
    state.settings.payments[methodName] = document.getElementById(`pay-method-${methodName}`).checked;
    renderSettingsPanel();
}

function renderStaffList() {
    const tbody = document.getElementById('settings-staff-tbody');
    if (!tbody) return;

    tbody.innerHTML = '';

    state.settings.staff.forEach((member, idx) => {
        const isCurrentUser = member.username === state.currentUser;
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td class="px-6 py-4 font-medium">${member.nombre} ${member.apellido}</td>
            <td class="px-6 py-4">${member.username}</td>
            <td class="px-6 py-4 text-right">
                ${isCurrentUser ? '' : `<button onclick="deleteStaffMember('${member.username}')" class="text-error hover:underline text-xs font-bold">Eliminar</button>`}
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function deleteStaffMember(username) {
    document.getElementById('delete-staff-name').innerText = username;
    document.getElementById('modal-delete-staff').classList.remove('hidden');
    document.getElementById('modal-delete-staff').dataset.username = username;
}

function closeDeleteStaffModal() {
    document.getElementById('modal-delete-staff').classList.add('hidden');
    document.getElementById('modal-delete-staff').dataset.username = '';
}

async function confirmDeleteStaffMember() {
    const username = document.getElementById('modal-delete-staff').dataset.username;
    if (!username) return;

    try {
        const resultado = await window.pywebview.api.eliminar_usuario(username);
        if (resultado.ok) {
            showToast(resultado.mensaje, 'success');
            await cargarUsuarios();
        } else {
            showToast(resultado.mensaje, 'error');
        }
    } catch (error) {
        console.error("Error eliminando usuario:", error);
        showToast('Error al eliminar usuario.', 'error');
    }
    closeDeleteStaffModal();
}

function showAddStaffPrompt() {
    document.getElementById('add-staff-name').value = '';
    document.getElementById('add-staff-username').value = '';
    document.getElementById('add-staff-password').value = '';
    document.getElementById('add-staff-role').value = 'Cajero';
    document.getElementById('modal-add-staff').classList.remove('hidden');
}

function closeAddStaffModal() {
    document.getElementById('modal-add-staff').classList.add('hidden');
}

async function confirmAddStaff() {
    const name = document.getElementById('add-staff-name').value.trim();
    const username = document.getElementById('add-staff-username').value.trim();
    const password = document.getElementById('add-staff-password').value.trim();

    if (!name || !username || !password) {
        showToast('Por favor, complete todos los campos obligatorios.', 'warning');
        return;
    }

    if (password.length < 6) {
        showToast('La contraseña debe tener al menos 6 caracteres.', 'warning');
        return;
    }

    const partes = name.split(' ');
    const nombre = partes[0] || '';
    const apellido = partes.slice(1).join(' ') || '';

    try {
        const resultado = await window.pywebview.api.agregar_usuario(username, password, nombre, apellido);
        if (resultado.ok) {
            showToast(resultado.mensaje, 'success');
            await cargarUsuarios();
        } else {
            showToast(resultado.mensaje, 'error');
        }
    } catch (error) {
        console.error("Error agregando usuario:", error);
        showToast('Error al agregar usuario.', 'error');
    }
    closeAddStaffModal();
}

async function cargarUsuarios() {
    try {
        const usuarios = await window.pywebview.api.listar_usuarios();
        state.settings.staff = usuarios;
        renderStaffList();
    } catch (error) {
        console.error("Error cargando usuarios:", error);
    }
}

function saveGlobalSettings() {
    showToast('Configuración guardada correctamente.', 'success');
    switchAppShellScreen('menu');
}
