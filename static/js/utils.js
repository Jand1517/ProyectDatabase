// ------------------ utils.js: Utility functions ------------------

function startLiveClock() {
    const updateClock = () => {
        const now = new Date();
        const options = { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', second: '2-digit' };
        const formatted = now.toLocaleDateString('es-ES', options);
        const timeMenu = document.getElementById('live-time-menu');
        if (timeMenu) {
            timeMenu.innerText = formatted;
        }
    };
    setInterval(updateClock, 1000);
    updateClock();
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3 transition-all transform translate-y-4 opacity-0 max-w-sm pointer-events-auto bg-on-surface text-surface`;
    
    let icon = 'check_circle';
    let iconClass = 'text-primary-fixed';
    if (type === 'warning') {
        icon = 'report_problem';
        iconClass = 'text-secondary-container';
    } else if (type === 'error') {
        icon = 'error';
        iconClass = 'text-error';
    } else if (type === 'info') {
        icon = 'info';
        iconClass = 'text-sky-400';
    }

    toast.innerHTML = `
        <span class="material-symbols-outlined ${iconClass}">${icon}</span>
        <span class="font-label-lg text-label-lg">${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.remove('translate-y-4', 'opacity-0');
    }, 50);

    setTimeout(() => {
        toast.classList.add('translate-y-4', 'opacity-0');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3000);
}
