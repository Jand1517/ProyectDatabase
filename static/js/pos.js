// ------------------ pos.js: POS cart ------------------

function exitPOSToAppShell(screenId) {
    showTopLevelView('app-shell');
    switchAppShellScreen(screenId);
    updateSidebarCartBadge();
}

function returnToPOS() {
    showTopLevelView('pos');
}

function finishSaleNoPrint() {
    showToast('Venta finalizada sin ticket impreso.', 'info');
    startNewPOSSale();
}

function updateSidebarCartBadge() {
    const btn = document.getElementById('side-btn-return-pos');
    const badge = document.getElementById('badge-cart-count');
    if (!btn || !badge) return;

    const count = state.cart.reduce((acc, item) => acc + item.quantity, 0);
    if (count > 0) {
        btn.classList.remove('hidden');
        badge.innerText = count;
    } else {
        btn.classList.add('hidden');
    }
}

function filterPOSSearchProduct() {
    const searchVal = document.getElementById('pos-product-search').value.toLowerCase().trim();
    const dropdown = document.getElementById('pos-search-results');
    
    if (!searchVal) {
        dropdown.classList.add('hidden');
        return;
    }

    dropdown.innerHTML = '';
    let matches = 0;

    state.products.forEach(p => {
        if (p.name.toLowerCase().includes(searchVal)) {
            matches++;
            const item = document.createElement('div');
            item.className = 'p-3 hover:bg-surface-variant cursor-pointer border-b border-outline-variant/10 flex justify-between items-center';
            item.onclick = () => {
                addProductToCart(p.id);
                document.getElementById('pos-product-search').value = '';
                dropdown.classList.add('hidden');
            };
            item.innerHTML = `
                <div class="flex flex-col">
                    <span class="font-bold text-on-surface text-sm">${p.name}</span>
                    <span class="text-xs text-on-surface-variant">Stock: ${p.stock} • Categoría: ${p.category}</span>
                </div>
                <span class="text-primary font-bold">$${p.price.toFixed(2)}</span>
            `;
            dropdown.appendChild(item);
        }
    });

    if (matches > 0) {
        dropdown.classList.remove('hidden');
    } else {
        dropdown.classList.add('hidden');
    }
}

function addProductToCart(productId) {
    const product = state.products.find(p => p.id === productId);
    if (!product) return;

    const cartItem = state.cart.find(item => item.id === productId);
    if (cartItem) {
        cartItem.quantity++;
    } else {
        state.cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            quantity: 1
        });
    }

    showToast(`"${product.name}" agregado a la orden.`, 'success');
    renderPOSCart();
    updateSidebarCartBadge();
}

function renderPOSCart() {
    const tbody = document.getElementById('pos-cart-tbody');
    const emptyView = document.getElementById('pos-empty-cart-view');

    if (state.cart.length === 0) {
        tbody.innerHTML = '';
        emptyView.classList.remove('hidden');
        document.getElementById('pos-grand-total').innerText = '$0.00';
        return;
    }

    emptyView.classList.add('hidden');
    tbody.innerHTML = '';

    let subtotalTotal = 0;

    state.cart.forEach(item => {
        const sub = item.price * item.quantity;
        subtotalTotal += sub;

        const tr = document.createElement('tr');
        tr.className = 'hover:bg-surface-container-low transition-colors group';

        tr.innerHTML = `
            <td class="px-8 py-6">
                <div class="flex flex-col">
                    <span class="font-headline-md text-lg text-on-surface">${item.name}</span>
                    <span class="font-label-md text-label-md text-tertiary flex items-center gap-1 mt-1">
                        <span class="material-symbols-outlined text-sm">add_circle</span> Extra de la casa
                    </span>
                </div>
            </td>
            <td class="px-8 py-6 font-body-lg text-on-surface-variant">$${item.price.toFixed(2)}</td>
            <td class="px-8 py-6">
                <div class="flex items-center gap-4">
                    <button onclick="adjustCartQty('${item.id}', -1)" class="w-8 h-8 flex items-center justify-center rounded-full bg-surface-container border border-outline-variant/40 hover:bg-surface-container-highest transition-colors">
                        <span class="material-symbols-outlined text-sm">remove</span>
                    </button>
                    <span class="font-headline-md text-lg min-w-[20px] text-center">${item.quantity}</span>
                    <button onclick="adjustCartQty('${item.id}', 1)" class="w-8 h-8 flex items-center justify-center rounded-full bg-surface-container border border-outline-variant/40 hover:bg-surface-container-highest transition-colors">
                        <span class="material-symbols-outlined text-sm">add</span>
                    </button>
                </div>
            </td>
            <td class="px-8 py-6 font-headline-md text-xl text-right text-primary font-bold">$${sub.toFixed(2)}</td>
        `;

        tbody.appendChild(tr);
    });

    document.getElementById('pos-grand-total').innerText = `$${subtotalTotal.toFixed(2)}`;

    document.getElementById('pos-order-type').value = state.posOrderType;
    document.getElementById('pos-customer-name').value = state.posCustomerName;
    document.getElementById('pos-notes-input').value = state.posNotes;
}

function adjustCartQty(itemId, amount) {
    const item = state.cart.find(c => c.id === itemId);
    if (!item) return;

    item.quantity += amount;
    if (item.quantity <= 0) {
        state.cart = state.cart.filter(c => c.id !== itemId);
        showToast('Producto removido del carrito.', 'warning');
    }

    renderPOSCart();
    updateSidebarCartBadge();
}

async function handleGuardarPendiente() {
    if (state.cart.length === 0) {
        showToast('El carrito está vacío.', 'warning');
        return;
    }

    const sub = state.cart.reduce((acc, c) => acc + (c.price * c.quantity), 0);
    const total = sub;

    const pedidoString = state.cart.map(item => `${item.id}=${item.quantity}`).join(',');

    try {
        const success = await window.pywebview.api.procesar_orden(state.posCustomerName, total, pedidoString);
        
        if (success) {
            showToast('Orden guardada en pendientes.', 'info');
            state.cart = [];
            state.posOrderType = "Para llevar";
            state.posCustomerName = "Mostrador";
            state.posNotes = "";
            state.currentPendingOrderId = null;
            showTopLevelView('app-shell');
            switchAppShellScreen('pending');
            updateSidebarCartBadge();
        } else {
            showToast('Error al guardar la orden.', 'error');
        }
    } catch (error) {
        console.error("Error guardando orden:", error);
        showToast('Error de comunicación.', 'error');
    }
}

async function processPOSPagoExacto() {
    if (state.cart.length === 0) {
        showToast('Su carrito está vacío. Agregue productos antes de cobrar.', 'warning');
        return;
    }

    const sub = state.cart.reduce((acc, c) => acc + (c.price * c.quantity), 0);
    const total = sub;

    const pedidoString = state.cart.map(item => `${item.id}=${item.quantity}`).join(',');

    try {
        let success;
        if (state.currentPendingOrderId) {
            success = await window.pywebview.api.concluir_pedido(state.currentPendingOrderId, total, pedidoString, 'Efectivo', total);
        } else {
            const orderSuccess = await window.pywebview.api.procesar_orden(state.posCustomerName, total, pedidoString);
            if (!orderSuccess) {
                showToast('Error al registrar la orden en el servidor.', 'error');
                return;
            }
            success = await window.pywebview.api.procesar_pago(total, pedidoString, 'Efectivo');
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
