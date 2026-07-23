// ------------------ state.js: Global state object and initialization ------------------

const state = {
    products: [],
    pendingOrders: [],
    cart: [],
    posOrderType: "Para llevar",
    posCustomerName: "Mostrador",
    posNotes: "Añadir extra de servilletas...",
    transactions: [],
    multipago: {
        received: 0,
        method: "Efectivo"
    },
    settings: {
        branchName: "Sandoichi - Sede Central",
        terminalId: "TERM-001",
        language: "Español (Latinoamérica)",
        timezone: "(GMT-06:00) Central America",
        email: "admin@sandoichi.com",
        payments: { cash: true, card: true },
        staff: []
    },
    currentUser: null,
    fondoInicial: 0,
    currentPendingOrderId: null
};

async function initializeAppData() {
    try {
        const rawIngredients = await window.pywebview.api.obtener_ingredientes();
        state.products = rawIngredients.map(item => ({
            id: String(item.id),
            name: item.nombre,
            category: item.categoria,
            stock: parseFloat(item.stock),
            minimoStock: parseFloat(item.minimo_stock) || 0,
            unit: 'unid.'
        }));
        state.pendingOrders = await window.pywebview.api.obtener_pedidos_pendientes();
        updateDashboardStats();
        console.log("App data initialized and mapped from backend:", state.products);
    } catch (error) {
        console.error("Error initializing app data:", error);
        showToast('Error al cargar datos iniciales del sistema', 'error');
    }
}

window.addEventListener('DOMContentLoaded', async () => {
    showTopLevelView('login');
    startLiveClock();
    if (!window.pywebview) {
        window.addEventListener('pywebviewready', initializeAppData);
    } else {
        initializeAppData();
    }
});
