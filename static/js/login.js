// login.js - Handles login form submission and validation

document.addEventListener('DOMContentLoaded', function () {
    const form = document.getElementById('loginForm');
    if (!form) return;

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value.trim();
        const errorDiv = document.getElementById('loginError');

        if (username === 'Admin' && password === '123') {
            localStorage.setItem('isAuthenticated', 'true');
            // redirect to dashboard (root)
            window.location.href = '/';
        } else {
            errorDiv.style.display = 'block';
        }
    });
});
