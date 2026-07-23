// ------------------ pending.js: Ordenes pendientes ------------------

let activeCancelPendingOrderId = null;

async function renderPendingOrders() {
    const grid = document.getElementById('pending-orders-grid');
    if (!grid) return;

    try {
        state.pendingOrders = await window.pywebview.api.obtener_pedidos_pendientes();
    } catch(e) {
        console.error("Error fetching pending orders:", e);
        showToast('Error al cargar pedidos pendientes', 'error');
    }

    updateDashboardStats();
    grid.innerHTML = '';

    if (state.pendingOrders.length === 0) {
        grid.innerHTML = `
            <div class="col-span-full py-12 flex flex-col items-center justify-center text-on-surface-variant opacity-60">
                <span class="material-symbols-outlined text-6xl mb-2">pending_actions</span>
                <h3 class="font-headline-md">No hay órdenes pendientes</h3>
            </div>
        `;
        return;
    }

    state.pendingOrders.forEach(o => {
        const card = document.createElement('div');
        card.className = 'bg-surface-container-lowest border border-outline-variant/30 rounded-xl overflow-hidden flex flex-col shadow-sm hover:shadow-md transition-shadow group';
        
        let itemsListHtml = '';
        o.productos.forEach(item => {
            const sub = item.precio * item.cantidad;
            itemsListHtml += `
                <div class="flex justify-between font-body-md text-body-md text-on-surface">
                    <span>${item.cantidad}x ${item.nombre_producto}</span>
                    <span class="text-on-surface-variant">$${sub.toFixed(2)}</span>
                </div>
            `;
        });

        card.innerHTML = `
            <div class="p-4 border-b border-outline-variant/20 flex justify-between items-start bg-surface-container-low/50">
                <div>
                    <span class="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">Pendiente</span>
                    <h3 class="font-headline-md text-headline-md text-primary mt-1">#${o.id_venta}</h3>
                </div>
                <div class="flex flex-col items-end">
                    <span class="font-label-md text-label-md text-on-surface-variant mt-1">${o.nombre_cliente}</span>
                </div>
            </div>
            <div class="p-4 flex-grow space-y-3">
                <div class="space-y-2">
                    ${itemsListHtml}
                </div>
                <div class="pt-3 border-t border-dashed border-outline-variant/50 flex justify-between items-center">
                    <span class="font-label-lg text-label-lg text-on-surface-variant">Total</span>
                    <span class="font-headline-md text-headline-md text-primary">$${o.total.toFixed(2)}</span>
                </div>
            </div>
            <div class="p-4 bg-surface-container-high/30 flex gap-3">
                <button onclick="concludePendingOrder(${o.id_venta})" class="flex-grow bg-primary text-on-primary font-label-lg text-label-lg h-12 flex items-center justify-center rounded-lg hover:bg-primary-container transition-all active:scale-95">
                    CONCLUIR COMPRA
                </button>
                <button onclick="anularPendingOrder(${o.id_venta})" class="p-2 border border-error/30 text-error rounded-lg hover:bg-error-container transition-colors active:scale-95" title="Cancelar Orden">
                    <span class="material-symbols-outlined">delete_outline</span>
                </button>
            </div>
        `;

        grid.appendChild(card);
    });
}

async function concludePendingOrder(orderId) {
    const order = state.pendingOrders.find(o => o.id_venta === orderId);
    if (!order) return;

    state.cart = [];
    order.productos.forEach(item => {
        const prod = state.products.find(p => p.name === item.nombre_producto);
        state.cart.push({
            id: prod ? prod.id : "00",
            name: item.nombre_producto,
            price: item.precio,
            quantity: item.cantidad
        });
    });

    state.posCustomerName = order.nombre_cliente;
    state.posNotes = `Orden pendiente #${orderId} concluida.`;
    state.currentPendingOrderId = orderId;

    showTopLevelView('pos');
    switchPOSScreen('pos');
    showToast(`Orden #${orderId} cargada en el carrito. Puede modificarla antes de cobrar.`, 'info');
}

function anularPendingOrder(orderId) {
    activeCancelPendingOrderId = orderId;
    document.getElementById('cancel-pending-id').innerText = orderId;
    document.getElementById('modal-cancel-pending').classList.remove('hidden');
}

function closeCancelPendingModal() {
    document.getElementById('modal-cancel-pending').classList.add('hidden');
    activeCancelPendingOrderId = null;
}

async function confirmAnularPendingOrder() {
    if (!activeCancelPendingOrderId) return;

    try {
        const success = await window.pywebview.api.cancelar_pedido_pendiente(activeCancelPendingOrderId);
        if (success) {
            state.pendingOrders = state.pendingOrders.filter(o => o.id_venta !== activeCancelPendingOrderId);
            showToast(`Orden #${activeCancelPendingOrderId} cancelada exitosamente.`, 'warning');
        } else {
            showToast('Error al cancelar la orden en el servidor.', 'error');
        }
    } catch (error) {
        console.error("Error cancelando pedido:", error);
        showToast('Error de comunicación al cancelar.', 'error');
    }

    renderPendingOrders();
    updateDashboardStats();
    closeCancelPendingModal();
}
