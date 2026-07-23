// ------------------ multipago.js: Pago y multipago ------------------



async function handleMultipagosClick() {
    if (state.cart.length === 0) {
        showToast('Su carrito está vacío. Agregue productos antes de cobrar.', 'warning');
        return;
    }

    if (state.currentPendingOrderId) {
        switchPOSScreen('multipago');
        return;
    }

    const sub = state.cart.reduce((acc, c) => acc + (c.price * c.quantity), 0);
    const total = sub;
    const pedidoString = state.cart.map(item => `${item.id}=${item.quantity}`).join(',');

    try {
        const orderSuccess = await window.pywebview.api.procesar_orden(state.posCustomerName, total, pedidoString);
        if (orderSuccess) {
            switchPOSScreen('multipago');
        } else {
            showToast('Error al registrar la orden en el servidor.', 'error');
        }
    } catch (error) {
        console.error("Error registrando orden para multipago:", error);
        showToast('Error de comunicación al registrar la orden.', 'error');
    }
}

function renderMultipagoScreen() {
    const listContainer = document.getElementById('multipago-summary-list');
    listContainer.innerHTML = '';

    let subtotal = 0;
    state.cart.forEach(item => {
        const itemSub = item.price * item.quantity;
        subtotal += itemSub;

        const div = document.createElement('div');
        div.className = 'flex justify-between items-center py-2 border-b border-outline/10';
        div.innerHTML = `
            <div class="flex flex-col">
                <span class="font-label-lg text-label-lg">${item.name}</span>
                <span class="text-xs text-on-surface-variant">x${item.quantity} piezas</span>
            </div>
            <span class="font-label-lg text-label-lg">$${itemSub.toFixed(2)}</span>
        `;
        listContainer.appendChild(div);
    });

    const total = subtotal;

    document.getElementById('multipago-total-val').innerText = `$${total.toFixed(2)}`;

    state.multipago.received = 0;
    state.multipago.method = "Efectivo";
    document.getElementById('multipago-custom-amount').value = '';
    
    const changeBox = document.getElementById('multipago-change-box');
    changeBox.classList.remove('ring-4', 'ring-secondary-container', 'bg-error', 'ring-error');
    document.getElementById('multipago-change-label').innerText = 'Cambio a Entregar';
    document.getElementById('multipago-change-display').innerText = '$0.00';
    document.getElementById('multipago-received-display').innerText = '$0.00';
    
    const cardBtn = document.getElementById('multipago-card-btn');
    if (!state.settings.payments.card) {
        cardBtn.classList.add('opacity-30', 'cursor-not-allowed');
        cardBtn.disabled = true;
    } else {
        cardBtn.classList.remove('opacity-30', 'cursor-not-allowed');
        cardBtn.disabled = false;
    }

    updateMultipagoDisplay(total);
}

function handleMultipagoCashBtn(amount) {
    state.multipago.received = amount;
    state.multipago.method = "Efectivo";
    document.getElementById('multipago-custom-amount').value = '';
    
    const sub = state.cart.reduce((acc, c) => acc + (c.price * c.quantity), 0);
    updateMultipagoDisplay(sub);
}

function handleMultipagoCustomInput(val) {
    const amount = parseFloat(val) || 0;
    state.multipago.received = amount;
    
    const sub = state.cart.reduce((acc, c) => acc + (c.price * c.quantity), 0);
    updateMultipagoDisplay(sub);
}

function handleMultipagoMethodToggle(method) {
    state.multipago.method = method;
    if (method === 'Tarjeta') {
        const sub = state.cart.reduce((acc, c) => acc + (c.price * c.quantity), 0);
        const total = sub;
        state.multipago.received = total;
        document.getElementById('multipago-custom-amount').value = total.toFixed(2);
        updateMultipagoDisplay(total);
    }
}

function updateMultipagoDisplay(total) {
    const received = state.multipago.received;
    const difference = received - total;
    const change = Math.max(0, difference);
    const falta = Math.max(0, -difference);

    document.getElementById('multipago-received-display').innerText = `$${received.toFixed(2)}`;

    const changeLabel = document.getElementById('multipago-change-label');
    const changeDisplay = document.getElementById('multipago-change-display');
    const changeBox = document.getElementById('multipago-change-box');

    if (received >= total && total > 0) {
        changeLabel.innerText = 'Cambio a Entregar';
        changeDisplay.innerText = `$${change.toFixed(2)}`;
        changeBox.classList.add('ring-4', 'ring-secondary-container');
        changeBox.classList.remove('bg-error', 'ring-error');
    } else if (falta > 0) {
        changeLabel.innerText = 'Falta por Pagar';
        changeDisplay.innerText = `$${falta.toFixed(2)}`;
        changeBox.classList.remove('ring-4', 'ring-secondary-container');
        changeBox.classList.add('bg-error', 'ring-error');
    } else {
        changeLabel.innerText = 'Cambio a Entregar';
        changeDisplay.innerText = `$0.00`;
        changeBox.classList.remove('ring-4', 'ring-secondary-container', 'bg-error', 'ring-error');
    }
}

async function confirmMultipagoSubmit() {
    const customInput = document.getElementById('multipago-custom-amount');
    const valorInput = parseFloat(customInput.value);
    
    const montoFinal = !isNaN(valorInput) && valorInput > 0 ? valorInput : state.multipago.received;

    const sub = state.cart.reduce((acc, c) => acc + (c.price * c.quantity), 0);
    const total = sub;

    console.log("DEBUG FRONTEND: Monto Final:", montoFinal, "Total esperado:", total);

    if (montoFinal < total) {
        showToast(`Monto insuficiente ($${montoFinal.toFixed(2)} < $${total.toFixed(2)}).`, 'error');
        return;
    }

    const pedidoString = state.cart.map(item => `${item.id}=${item.quantity}`).join(',');

    try {
        let success;
        if (state.currentPendingOrderId) {
            success = await window.pywebview.api.concluir_pedido(state.currentPendingOrderId, montoFinal, pedidoString, state.multipago.method, total);
        } else {
            success = await window.pywebview.api.procesar_pago(montoFinal, pedidoString, state.multipago.method);
        }
        
        if (success) {
            showToast('Venta procesada exitosamente.', 'success');
            if (state.currentPendingOrderId) {
                state.pendingOrders = state.pendingOrders.filter(o => o.id_venta !== state.currentPendingOrderId);
            }
            state.cart = [];
            state.posOrderType = "Para llevar";
            state.posCustomerName = "Mostrador";
            state.posNotes = "";
            state.currentPendingOrderId = null;
            updateDashboardStats();
            switchPOSScreen('ticket');
            document.getElementById('ticket-success-sub').innerText = `Transacción completada por total de $${total.toFixed(2)}.`;
            updateSidebarCartBadge();
        } else {
            showToast('Error al procesar el pago en el servidor.', 'error');
        }
    } catch (error) {
        console.error("Error procesando pago:", error);
        showToast('Error de comunicación.', 'error');
    }
}



function startNewPOSSale() {
    state.cart = [];
    state.posOrderType = "Para llevar";
    state.posCustomerName = "Mostrador";
    state.posNotes = "";
    state.currentPendingOrderId = null;
    showTopLevelView('app-shell');
    updateSidebarCartBadge();
}

function confirmFondoInicial() {
    const input = document.getElementById('fondo-inicial-input');
    const fondoisInicial = parseFloat(input.value) || 0;

    if (fondoisInicial <= 0) {
        showToast('Ingresa un monto válido para el fondo inicial.', 'error');
        return;
    }

    state.fondoInicial = fondoisInicial;
    document.getElementById('modal-fondo-inicial').classList.add('hidden');
    showTopLevelView('app-shell');
    showToast(`Jornada iniciada con fondo de $${fondoisInicial.toFixed(2)}`, 'success');
}
