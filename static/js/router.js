// ------------------ router.js: Navigation functions ------------------

function showTopLevelView(viewId) {
    document.getElementById('view-login').classList.add('hidden');
    document.getElementById('view-app-shell').classList.add('hidden');
    document.getElementById('view-pos-shell').classList.add('hidden');

    if (viewId === 'login') {
        document.getElementById('view-login').classList.remove('hidden');
    } else if (viewId === 'app-shell') {
        document.getElementById('view-app-shell').classList.remove('hidden');
        switchAppShellScreen('menu');
    } else if (viewId === 'pos') {
        document.getElementById('view-pos-shell').classList.remove('hidden');
        switchPOSScreen('pos');
    }
}

function switchAppShellScreen(screenId) {
    const screens = document.querySelectorAll('.app-screen');
    screens.forEach(s => s.classList.add('hidden'));

    const activeScreen = document.getElementById(`screen-${screenId}`);
    if (activeScreen) {
        activeScreen.classList.remove('hidden');
    }

    const btns = document.querySelectorAll('.sidebar-btn');
    btns.forEach(b => {
        b.classList.remove('bg-secondary-container', 'text-on-secondary-container', 'font-bold');
        b.classList.add('text-on-surface-variant', 'hover:bg-surface-variant/50');
    });

    const activeBtn = document.getElementById(`side-btn-${screenId}`);
    if (activeBtn) {
        activeBtn.classList.add('bg-secondary-container', 'text-on-secondary-container', 'font-bold');
        activeBtn.classList.remove('text-on-surface-variant', 'hover:bg-surface-variant/50');
    }

    const topNavBtns = document.querySelectorAll('.top-nav-btn');
    topNavBtns.forEach(b => {
        b.classList.remove('text-primary', 'font-bold', 'border-b-2', 'border-primary', 'pb-1', 'rounded-none');
        b.classList.add('text-on-surface-variant', 'font-medium', 'rounded-lg');
    });

    const topNavMap = { 'menu': 'top-nav-ventas', 'inventory': 'top-nav-inventario', 'completed': 'top-nav-reportes' };
    const activeTopNavId = topNavMap[screenId];
    if (activeTopNavId) {
        const activeTopNav = document.getElementById(activeTopNavId);
        if (activeTopNav) {
            activeTopNav.classList.add('text-primary', 'font-bold', 'border-b-2', 'border-primary', 'pb-1', 'rounded-none');
            activeTopNav.classList.remove('text-on-surface-variant', 'font-medium', 'rounded-lg');
        }
    }

    if (screenId === 'menu') {
        renderMenuProducts();
        updateDashboardStats();
    } else if (screenId === 'inventory') {
        renderInventoryTable();
    } else if (screenId === 'pending') {
        renderPendingOrders();
    } else if (screenId === 'completed') {
        renderCompletedTransactions();
    } else if (screenId === 'settings') {
        renderSettingsPanel();
    }
}

function switchPOSScreen(posScreenId) {
    const screens = document.querySelectorAll('.pos-screen');
    screens.forEach(s => s.classList.add('hidden'));

    const activeScreen = document.getElementById(`screen-${posScreenId}`);
    if (activeScreen) {
        activeScreen.classList.remove('hidden');
    }

    const tabBtn = document.getElementById('pos-header-tab-pos');
    if (posScreenId === 'pos') {
        tabBtn.classList.add('border-b-4', 'border-primary', 'text-primary', 'font-bold');
        tabBtn.classList.remove('text-on-surface-variant', 'font-medium');
        renderPOSCart();
    } else {
        tabBtn.classList.remove('border-b-4', 'border-primary', 'text-primary', 'font-bold');
        tabBtn.classList.add('text-on-surface-variant', 'font-medium');
    }

    if (posScreenId === 'multipago') {
        renderMultipagoScreen();
    }
}
