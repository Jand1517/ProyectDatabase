// ------------------ corte.js: Corte de caja y logout ------------------

let corteCashTotal = 0;

async function openCorteCajaModal() {
    let cashTotal = 0;
    let cardTotal = 0;

    try {
        const completados = await window.pywebview.api.obtener_completados();
        if (completados && completados.length > 0) {
            completados.forEach(c => {
                const total = parseFloat(c.total) || 0;
                if (c.cortado===0) {
                if (c.metodo_pago === 'Efectivo') {
                    cashTotal += total;
                } else if (c.metodo_pago === 'Tarjeta') {
                    cardTotal += total;
                }
                }                
            });
        }
    } catch (error) {
        console.error("Error cargando datos para corte de caja:", error);
    }

    corteCashTotal = cashTotal;
    const salesTotal = cashTotal + cardTotal;
    const fondoInicial = state.fondoInicial;
    const expectedCash = fondoInicial + cashTotal;

    document.getElementById('corte-sales-cash').innerText = `$${cashTotal.toFixed(2)}`;
    document.getElementById('corte-sales-card').innerText = `$${cardTotal.toFixed(2)}`;
    document.getElementById('corte-sales-total').innerText = `$${salesTotal.toFixed(2)}`;
    document.getElementById('corte-fondo-inicial').innerText = `$${fondoInicial.toFixed(2)}`;
    document.getElementById('corte-expected-cash').innerText = `$${expectedCash.toFixed(2)}`;

    document.getElementById('corte-counted-input').value = expectedCash.toFixed(2);
    calculateCorteDiferencia(expectedCash);

    document.getElementById('modal-corte-caja').classList.remove('hidden');
}

function closeCorteCajaModal() {
    document.getElementById('modal-corte-caja').classList.add('hidden');
}

function calculateCorteDiferencia(countedVal) {
    const counted = parseFloat(countedVal) || 0;
    const expectedCash = state.fondoInicial + corteCashTotal;
    const diff = counted - expectedCash;

    const diffDisplay = document.getElementById('corte-difference');
    diffDisplay.innerText = `$${diff.toFixed(2)}`;

    if (diff === 0) {
        diffDisplay.className = 'text-headline-md font-bold text-primary';
        diffDisplay.parentElement.className = 'bg-surface-container h-16 flex flex-col justify-center px-4 rounded-lg border-l-4 border-primary';
    } else {
        diffDisplay.className = 'text-headline-md font-bold text-error';
        diffDisplay.parentElement.className = 'bg-error-container h-16 flex flex-col justify-center px-4 rounded-lg border-l-4 border-error';
    }
}

async function confirmCorteCajaSubmit() {
    console.log("Ejecutando confirmCorteCajaSubmit...");
    try {
        const resultado = await window.pywebview.api.marcar_ventas_como_cortadas();
        console.log("Respuesta del backend:", resultado);
        closeCorteCajaModal();
        openLogoutModal();
        showToast('Corte de caja registrado.', 'success');
    } catch (error) {
        console.error("Error en confirmCorteCajaSubmit:", error);
        showToast('Error al registrar el corte.', 'error');
        closeCorteCajaModal();
        openLogoutModal();
    }
}

function openLogoutModal() {
    document.getElementById('modal-logout').classList.remove('hidden');
}

function closeLogoutModal() {
    document.getElementById('modal-logout').classList.add('hidden');
}

function confirmLogout() {
    console.log("Cerrando sesión...");
    window.pywebview.api.marcar_ventas_como_cortadas()
        .then(() => {
            console.log("Ventas marcadas como cortadas");
            state.currentUser = null;
            state.cart = [];
            state.fondoInicial = 0;
            closeLogoutModal();
            showTopLevelView('login');
            showToast('Sesión cerrada correctamente.', 'info');
        })
        .catch(err => {
            console.error("Error al marcar ventas:", err);
            // Igual cierra sesión
            state.currentUser = null;
            state.cart = [];
            state.fondoInicial = 0;
            closeLogoutModal();
            showTopLevelView('login');
            showToast('Sesión cerrada.', 'info');
        });
}
