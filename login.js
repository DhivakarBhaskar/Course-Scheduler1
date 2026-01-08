// Login functionality
document.getElementById('loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const referenceNumber = document.getElementById('referenceNumber').value.trim();
    const errorMessage = document.getElementById('errorMessage');
    const successMessage = document.getElementById('successMessage');
    
    // Hide previous messages
    errorMessage.style.display = 'none';
    successMessage.style.display = 'none';
    
    if (!referenceNumber) {
        errorMessage.textContent = 'Please enter your reference number';
        errorMessage.style.display = 'block';
        return;
    }
    
    // Validate reference number: 8 digits starting with "250"
    const refPattern = /^250\d{5}$/;
    if (!refPattern.test(referenceNumber)) {
        errorMessage.textContent = 'Reference number must be 8 digits starting with "250" (e.g., 25012345)';
        errorMessage.style.display = 'block';
        return;
    }
    
    // Store reference number in sessionStorage and localStorage
    sessionStorage.setItem('referenceNumber', referenceNumber);
    sessionStorage.setItem('studentId', referenceNumber);
    localStorage.setItem('referenceNumber', referenceNumber);
    
    successMessage.textContent = 'Login successful! Redirecting...';
    successMessage.style.display = 'block';
    
    // Redirect to main page after 1 second
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 1000);
});

// Real-time input validation
document.getElementById('referenceNumber').addEventListener('input', (e) => {
    const input = e.target;
    const value = input.value;
    const errorMessage = document.getElementById('errorMessage');
    
    // Only allow numbers
    input.value = value.replace(/[^0-9]/g, '');
    
    // Hide error if valid format
    if (input.value.length <= 8 && (input.value === '' || input.value.startsWith('250'))) {
        errorMessage.style.display = 'none';
    }
});

// Check if already logged in
window.addEventListener('DOMContentLoaded', () => {
    const refNumber = sessionStorage.getItem('referenceNumber');
    if (refNumber) {
        // Already logged in, redirect to main page
        window.location.href = 'index.html';
    }
});

