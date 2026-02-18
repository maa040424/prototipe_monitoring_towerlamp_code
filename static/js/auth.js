// auth.js - Handles client-side authentication checks and logout button

document.addEventListener('DOMContentLoaded', function () {
    const isAuth = localStorage.getItem('isAuthenticated') === 'true';
    const logoutBtn = document.getElementById('logoutBtn');
    const loginPath = '/login';
    const currentPath = window.location.pathname;

    // Show/hide logout button
    if (logoutBtn) {
        if (isAuth) {
            logoutBtn.classList.remove('d-none');
        } else {
            logoutBtn.classList.add('d-none');
        }
    }

    // Redirect unauthenticated users (except login page and static assets)
    if (!isAuth && !currentPath.endsWith('login') && !currentPath.includes('static')) {
        window.location.href = loginPath;
        return;
    }

    // Logout handler
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function (e) {
            e.preventDefault();
            localStorage.removeItem('isAuthenticated');
            window.location.href = loginPath;
        });
    }
});
