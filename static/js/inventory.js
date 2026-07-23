// ------------------ inventory.js: Inventario ------------------

async function renderInventoryTable() {
    const tbody = document.getElementById('inventory-tbody');
    if (!tbody) return;

    try {
        const rawData = await window.pywebview.api.obtener_ingredientes();
        state.products = rawData.map(item => ({
            id: String(item.id),
            name: item.nombre,
            category: item.categoria,
            stock: parseFloat(item.stock),
            minimoStock: parseFloat(item.minimo_stock) || 0,
            unit: 'unid.'
        }));
    } catch(e) {
        console.error("Error fetching inventory:", e);
    }

    tbody.innerHTML = '';
    const searchVal = document.getElementById('inventory-search').value.toLowerCase().trim();

    let lowStockCount = 0;
    const uniqueCategories = new Set();

    state.products.forEach(p => {
        uniqueCategories.add(p.category);
        if (p.stock <= p.minimoStock) lowStockCount++;
    });

    document.getElementById('inv-total-products').innerText = state.products.length;
    document.getElementById('inv-low-stock').innerText = lowStockCount;
    document.getElementById('inv-categories').innerText = uniqueCategories.size;

    state.products.forEach((p, idx) => {
        if (searchVal && !p.name.toLowerCase().includes(searchVal)) {
            return;
        }

        const stock = parseFloat(p.stock);
        const isLow = stock <= p.minimoStock;
        const tr = document.createElement('tr');
        tr.className = 'order-row group hover:bg-surface-variant/20 transition-colors';
        
        let stockCell = `
            <div class="flex items-center gap-2">
                <span class="font-headline-md font-bold text-primary">${stock.toFixed(2)}</span>
                <span class="text-on-surface-variant font-label-md text-label-md">${p.unit}</span>
            </div>
        `;

        if (isLow) {
            stockCell = `
                <div class="flex items-center gap-2">
                    <span class="font-headline-md font-bold text-error">${stock.toFixed(2)}</span>
                    <span class="text-on-surface-variant font-label-md text-label-md">${p.unit}</span>
                    <div class="bg-error-container text-error p-1 rounded flex items-center" title="Stock Crítico">
                        <span class="material-symbols-outlined text-sm" style="font-variation-settings: 'FILL' 1;">warning</span>
                    </div>
                </div>
            `;
        }

        tr.innerHTML = `
            <td class="px-6 py-4 font-label-md text-label-md text-on-surface-variant">${p.id}</td>
            <td class="px-6 py-4 font-body-md text-body-md font-bold text-on-surface">${p.name}</td>
            <td class="px-6 py-4">
                <span class="bg-secondary-container text-on-secondary-container px-3 py-1 text-xs font-bold uppercase tracking-tight rounded">${p.category}</span>
            </td>
            <td class="px-6 py-4">${stockCell}</td>
            <td class="px-6 py-4 text-right">
                <div class="flex justify-end gap-2">
                    <button onclick="openAddStockModal('${p.id}')" class="p-2 text-primary hover:bg-primary-container/10 transition-all rounded-lg active:scale-90" title="Añadir stock">
                        <span class="material-symbols-outlined">add_circle</span>
                    </button>
                    <button onclick="openDeleteProductModal('${p.id}')" class="p-2 text-error hover:bg-error-container/20 transition-all rounded-lg active:scale-90" title="Eliminar producto">
                        <span class="material-symbols-outlined">delete</span>
                    </button>
                </div>
            </td>
        `;

        tbody.appendChild(tr);
    });
}

function showAddProductScreen() {
    document.getElementById('screen-inventory').classList.add('hidden');
    document.getElementById('screen-add-product').classList.remove('hidden');

    document.getElementById('p-name').value = '';
    document.getElementById('p-category').selectedIndex = 0;
    document.getElementById('p-stock').value = '';
    document.getElementById('p-min-stock').value = '';
}

async function handleNewIngredientSubmit(event) {
    event.preventDefault();
    const name = document.getElementById('p-name').value.trim();
    const category = document.getElementById('p-category').value;
    const stock = parseFloat(document.getElementById('p-stock').value) || 0;
    const minStock = parseFloat(document.getElementById('p-min-stock').value) || 0;

    try {
        const success = await window.pywebview.api.registrar_ingrediente(name, category, stock, minStock);
        if (success) {
            showToast(`Ingrediente "${name}" agregado exitosamente.`, 'success');
            switchAppShellScreen('inventory');
        } else {
            showToast('Error al registrar el ingrediente.', 'error');
        }
    } catch (error) {
        console.error("Error registrando ingrediente:", error);
        showToast('Error de comunicación con el servidor.', 'error');
    }
}

function showAddNewProductScreen() {
    document.getElementById('screen-inventory').classList.add('hidden');
    document.getElementById('screen-add-new-product').classList.remove('hidden');

    document.getElementById('np-name').value = '';
    document.getElementById('np-category').selectedIndex = 0;
    document.getElementById('np-price').value = '';
    document.getElementById('np-ingredients').value = '';
}

async function handleNewProductSubmit(event) {
    event.preventDefault();
    const nombre = document.getElementById('np-name').value.trim();
    const categoria = document.getElementById('np-category').value;
    const precio = parseFloat(document.getElementById('np-price').value) || 0;
    const ingredientes = document.getElementById('np-ingredients').value.trim();

    if (!nombre || !categoria || precio <= 0 || !ingredientes) {
        showToast('Por favor completa todos los campos correctamente.', 'error');
        return;
    }

    try {
        const success = await window.pywebview.api.registrar_producto(nombre, categoria, precio, ingredientes);
        if (success) {
            showToast(`Producto "${nombre}" agregado exitosamente.`, 'success');
            switchAppShellScreen('inventory');
        } else {
            showToast('Error al registrar el producto. Verifica que los ingredientes existan.', 'error');
        }
    } catch (error) {
        console.error("Error registrando producto:", error);
        showToast('Error de comunicación con el servidor.', 'error');
    }
}

async function triggerPDFDownload() {
    showToast('Generando reporte PDF de ingredientes con stock bajo...', 'info');
    try {
        const ruta = await window.pywebview.api.descargar_pdf_faltantes();
        if (ruta) {
            showToast(`PDF descargado en: ${ruta}`, 'success');
        } else {
            showToast('No hay ingredientes con stock bajo.', 'info');
        }
    } catch (error) {
        console.error("Error generando PDF:", error);
        showToast('Error al generar el PDF.', 'error');
    }
}

function openAddStockModal(productId) {
    const product = state.products.find(p => p.id === productId);
    if (!product) return;

    state.activeAddStockProduct = product;
    document.getElementById('add-stock-pname').innerText = product.name;
    document.getElementById('add-stock-pcurrent').innerText = `${product.stock.toFixed(2)} ${product.unit}`;
    document.getElementById('stock-input').value = 0;

    document.getElementById('modal-add-stock').classList.remove('hidden');
}

function closeAddStockModal() {
    document.getElementById('modal-add-stock').classList.add('hidden');
    state.activeAddStockProduct = null;
}

function adjustAddStockValue(amount) {
    const inp = document.getElementById('stock-input');
    let currentVal = parseInt(inp.value) || 0;
    inp.value = Math.max(0, currentVal + amount);
}

async function confirmAddStock() {
    if (!state.activeAddStockProduct) return;

    const qtyToAdd = parseFloat(document.getElementById('stock-input').value) || 0;
    if (qtyToAdd <= 0) {
        showToast('Por favor ingrese una cantidad mayor que 0.', 'warning');
        return;
    }

    try {
        const success = await window.pywebview.api.agregar_existencias(state.activeAddStockProduct.id, qtyToAdd);
        if (success) {
            showToast(`Stock actualizado exitosamente.`, 'success');
            closeAddStockModal();
            renderInventoryTable();
        } else {
            showToast('Error al actualizar el stock en la base de datos.', 'error');
        }
    } catch (error) {
        console.error("Error al actualizar stock:", error);
        showToast('Error de comunicación con el servidor.', 'error');
    }
}

function openDeleteProductModal(productId) {
    const product = state.products.find(p => p.id === productId);
    if (!product) return;

    state.activeDeleteProduct = product;
    document.getElementById('delete-modal-pname').innerText = product.name;
    document.getElementById('modal-delete-product').classList.remove('hidden');
}

function closeDeleteProductModal() {
    document.getElementById('modal-delete-product').classList.add('hidden');
    state.activeDeleteProduct = null;
}

async function confirmDeleteProduct() {
    if (!state.activeDeleteProduct) return;

    try {
        const success = await window.pywebview.api.eliminar_Ingrediente(state.activeDeleteProduct.id);
        if (success) {
            showToast(`Producto eliminado correctamente.`, 'success');
            closeDeleteProductModal();
            renderInventoryTable();
        } else {
            showToast('Error al eliminar el producto.', 'error');
        }
    } catch (error) {
        console.error("Error al eliminar producto:", error);
        showToast('Error de comunicación con el servidor.', 'error');
    }
}
