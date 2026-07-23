// ------------------ menu.js: Menu principal ------------------

function updateDashboardStats() {
    const totalProducts = document.getElementById('menu-total-products');
    if (totalProducts) totalProducts.innerText = state.products.length;
    const pendingBadge = document.getElementById('badge-pending-count');
    if (pendingBadge) pendingBadge.innerText = state.pendingOrders.length;
    const statsPending = document.getElementById('stats-menu-pending');
    if (statsPending) statsPending.innerText = state.pendingOrders.length;
}

async function renderMenuProducts() {
    const container = document.getElementById('menu-product-list');
    if (!container) return;

    try {
        const rawProducts = await window.pywebview.api.obtener_productos_venta();
        state.products = rawProducts.map(item => ({
            id: String(item.id),
            name: item.nombre,
            category: item.categoria,
            price: parseFloat(item.precio) || 0.00
        }));
        console.log("Productos para la venta cargados:", state.products);
    } catch(e) {
        console.error("Error fetching products for sale:", e);
        showToast('Error al cargar menú de productos', 'error');
    }

    container.innerHTML = '';

    state.products.forEach(p => {
        const card = document.createElement('div');
        card.className = 'menu-product-item flex items-center justify-between p-4 bg-surface rounded-lg border border-outline-variant/10 hover:bg-surface-variant/30 transition-colors cursor-pointer';
        card.setAttribute('data-pname', p.name.toLowerCase());
        card.onclick = (e) => {
            if (e.target.type !== 'checkbox') {
                const check = card.querySelector('input[type="checkbox"]');
                check.checked = !check.checked;
            }
            updateMenuCheckedCount();
        };

        card.innerHTML = `
            <div class="flex flex-col">
                <span class="font-headline-md text-on-surface">${p.name}</span>
                <span class="text-xs text-on-surface-variant opacity-75">Precio: $${parseFloat(p.price).toFixed(2)}</span>
            </div>
            <input class="w-6 h-6 rounded border-outline-variant text-primary focus:ring-primary cursor-pointer" type="checkbox" data-pid="${p.id}" value="${p.id}">
        `;

        container.appendChild(card);
    });
    updateMenuCheckedCount();
}

function filterMenuProducts() {
    const val = document.getElementById('menu-search-input').value.toLowerCase().trim();
    const items = document.querySelectorAll('.menu-product-item');
    items.forEach(item => {
        const name = item.getAttribute('data-pname');
        if (name.includes(val)) {
            item.classList.remove('hidden');
        } else {
            item.classList.add('hidden');
        }
    });
}

function updateMenuCheckedCount() {
    const checked = document.querySelectorAll('#menu-product-list input[type="checkbox"]:checked');
    document.getElementById('checked-menu-items-count').innerText = `${checked.length} productos seleccionados`;
}

function generatePOSOrderFromMenu() {
    const checkedBoxes = document.querySelectorAll('#menu-product-list input[type="checkbox"]:checked');

    if (checkedBoxes.length === 0) {
        showToast('Por favor, seleccione al menos un producto para generar la orden.', 'warning');
        return;
    }

    if (state.cart.length > 0) {
        document.getElementById('modal-active-order').classList.remove('hidden');
        return;
    }

    proceedWithNewOrder(checkedBoxes);
}

function confirmReplaceOrder() {
    document.getElementById('modal-active-order').classList.add('hidden');
    const checkedBoxes = document.querySelectorAll('#menu-product-list input[type="checkbox"]:checked');
    proceedWithNewOrder(checkedBoxes);
}

function closeActiveOrderModal() {
    document.getElementById('modal-active-order').classList.add('hidden');
}

function proceedWithNewOrder(checkedBoxes) {
    state.cart = [];
    state.posOrderType = "Para llevar";
    state.posCustomerName = "Mostrador";
    state.posNotes = "Añadir extra de servilletas...";

    checkedBoxes.forEach(box => {
        const pId = box.getAttribute('data-pid');
        const product = state.products.find(p => p.id == pId);
        if (product) {
            state.cart.push({
                id: product.id,
                name: product.name,
                price: parseFloat(product.price),
                quantity: 1
            });
        }
    });

    showTopLevelView('pos');
    updateSidebarCartBadge();
    showToast('Comanda cargada exitosamente en el Punto de Venta.', 'success');
}
