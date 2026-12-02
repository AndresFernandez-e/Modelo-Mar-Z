/**
 * SoporteColab - JavaScript del Frontend
 * Funcionalidades de interacción del lado del cliente
 */
document.addEventListener('DOMContentLoaded', function () {

    // ─── Auto-dismiss alerts after 5 seconds ────────────
    const alerts = document.querySelectorAll('.alert-dismissible');
    alerts.forEach(function (alert) {
        setTimeout(function () {
            const bsAlert = bootstrap.Alert.getOrCreateInstance(alert);
            bsAlert.close();
        }, 5000);
    });

    // ─── Confirmar acciones destructivas ─────────────────
    const formsConfirmar = document.querySelectorAll('form[data-confirm]');
    formsConfirmar.forEach(function (form) {
        form.addEventListener('submit', function (e) {
            const mensaje = form.getAttribute('data-confirm') || '¿Está seguro de realizar esta acción?';
            if (!confirm(mensaje)) {
                e.preventDefault();
            }
        });
    });

    // ─── Tooltips de Bootstrap ───────────────────────────
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.map(function (tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
    });

    // ─── Character counter for textareas ─────────────────
    const textareas = document.querySelectorAll('textarea[maxlength]');
    textareas.forEach(function (textarea) {
        const maxLength = textarea.getAttribute('maxlength');
        const counter = document.createElement('div');
        counter.className = 'form-text text-end';
        counter.textContent = `0 / ${maxLength}`;
        textarea.parentNode.appendChild(counter);

        textarea.addEventListener('input', function () {
            counter.textContent = `${textarea.value.length} / ${maxLength}`;
            if (textarea.value.length > maxLength * 0.9) {
                counter.classList.add('text-warning');
            } else {
                counter.classList.remove('text-warning');
            }
        });
    });

    // ─── Active nav link ─────────────────────────────────
    const currentPath = window.location.pathname;
    const navLinks = document.querySelectorAll('.navbar-nav .nav-link');
    navLinks.forEach(function (link) {
        const href = link.getAttribute('href');
        if (href && currentPath.startsWith(href) && href !== '/') {
            link.classList.add('active');
        }
    });
});
