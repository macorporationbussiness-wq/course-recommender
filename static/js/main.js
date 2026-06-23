// ===== MAIN JAVASCRIPT - CONSOLIDATED =====

// ===== FORM HANDLING =====
let currentStep = 1;
const totalSteps = 3;

document.addEventListener('DOMContentLoaded', function() {
    initializeForm();
    initializeResultPage();
});

// Initialize form functionality
function initializeForm() {
    const nextBtn = document.getElementById('nextBtn');
    const prevBtn = document.getElementById('prevBtn');
    const submitBtn = document.getElementById('submitBtn');
    const form = document.getElementById('recommendation-form');

    // Exit early if form doesn't exist (result page)
    if (!form) return;

    if (nextBtn) {
        nextBtn.addEventListener('click', function(e) {
            e.preventDefault();
            if (validateStep(currentStep)) {
                showStep(currentStep + 1);
            }
        });
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', function(e) {
            e.preventDefault();
            showStep(currentStep - 1);
        });
    }

    if (form) {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            if (validateStep(currentStep)) {
                form.submit();
            }
        });
    }

    // Add keyboard navigation
    document.addEventListener('keydown', function(e) {
        if (e.key === 'ArrowRight' && currentStep < totalSteps) {
            if (validateStep(currentStep)) {
                showStep(currentStep + 1);
            }
        } else if (e.key === 'ArrowLeft' && currentStep > 1) {
            showStep(currentStep - 1);
        }
    });
}

// Validate current step inputs
function validateStep(step) {
    const inputs = document.querySelectorAll(`.form-step[data-step="${step}"] .form-control`);
    let isValid = true;

    inputs.forEach(input => {
        if (!input.value) {
            input.style.borderColor = '#EF4444';
            isValid = false;
            
            // Remove error styling after 3 seconds
            setTimeout(() => {
                input.style.borderColor = '';
            }, 3000);
        }
    });

    return isValid;
}

// Show specific form step
function showStep(step) {
    if (step < 1 || step > totalSteps) return;

    // Hide all steps with animation
    document.querySelectorAll('.form-step').forEach(el => {
        el.classList.remove('active');
    });

    // Update step indicators
    document.querySelectorAll('.step-indicator').forEach((el, index) => {
        if (index + 1 <= step) {
            el.classList.add('active');
        } else {
            el.classList.remove('active');
        }
    });

    // Show current step
    const currentStepElement = document.querySelector(`.form-step[data-step="${step}"]`);
    if (currentStepElement) {
        currentStepElement.classList.add('active');
    }

    // Update button visibility
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const submitBtn = document.getElementById('submitBtn');

    if (prevBtn && nextBtn && submitBtn) {
        if (step === 1) {
            prevBtn.style.display = 'none';
            nextBtn.style.display = 'flex';
            submitBtn.style.display = 'none';
        } else if (step === totalSteps) {
            prevBtn.style.display = 'flex';
            nextBtn.style.display = 'none';
            submitBtn.style.display = 'flex';
        } else {
            prevBtn.style.display = 'flex';
            nextBtn.style.display = 'flex';
            submitBtn.style.display = 'none';
        }
    }

    currentStep = step;

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ===== RESULT PAGE FUNCTIONALITY =====

function initializeResultPage() {
    const resultNav = document.querySelector('.result-navigation');
    
    // Only run on result page
    if (!resultNav) return;

    // Add animation to confidence progress bar
    const confidenceProgress = document.querySelector('.confidence-progress');
    if (confidenceProgress) {
        // Trigger animation by re-flowing
        setTimeout(() => {
            confidenceProgress.style.transition = 'width 1.5s ease-out';
        }, 100);
    }
}

// Save recommendation to wishlist
function saveRecommendation() {
    const courseName = document.querySelector('.course-title')?.textContent || 'Course';
    showNotification(`✓ "${courseName}" saved to your wishlist!`, 'success');
}

// Share recommendation result
function shareResult() {
    const courseName = document.querySelector('.course-title')?.textContent || 'a course';
    const text = `I got the recommendation: ${courseName} based on my learning preferences! Check out this AI-powered course recommender!`;
    
    if (navigator.share) {
        navigator.share({
            title: 'Course Recommendation',
            text: text,
            url: window.location.href
        });
    } else {
        showNotification(text, 'info');
    }
}

// Show notification/toast message
function showNotification(message, type = 'info') {
    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <div class="toast-content">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        </div>
    `;
    
    // Add styles if not already present
    if (!document.querySelector('style[data-toast]')) {
        const style = document.createElement('style');
        style.setAttribute('data-toast', 'true');
        style.textContent = `
            .toast {
                position: fixed;
                top: 20px;
                right: 20px;
                padding: 1rem 1.5rem;
                border-radius: 8px;
                background: white;
                box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
                z-index: 9999;
                animation: slideIn 0.3s ease-out;
            }
            .toast-content {
                display: flex;
                align-items: center;
                gap: 0.75rem;
            }
            .toast-success {
                color: #10B981;
            }
            .toast-error {
                color: #EF4444;
            }
            .toast-info {
                color: #3B82F6;
            }
            @keyframes slideIn {
                from {
                    transform: translateX(400px);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(toast);
    
    // Remove after 3 seconds
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease-out reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ===== SMOOTH SCROLL BEHAVIOR =====
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({ behavior: 'smooth' });
        }
    });
});

// ===== UTILITY FUNCTIONS =====

// Format text to title case
function toTitleCase(str) {
    return str.replace(/\w\S*/g, function(txt) {
        return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase();
    });
}

// Debounce function for performance
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// ===== ACCESSIBILITY IMPROVEMENTS =====

// Add keyboard focus indicators
document.querySelectorAll('button, a, input, select').forEach(element => {
    element.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && (this.tagName === 'A' || this.tagName === 'BUTTON')) {
            this.click();
        }
    });
});

// Add focus visible styles
const style = document.createElement('style');
style.textContent = `
    button:focus-visible,
    a:focus-visible,
    input:focus-visible,
    select:focus-visible {
        outline: 2px solid #667EEA;
        outline-offset: 2px;
    }
`;
document.head.appendChild(style);

// ===== PAGE LOAD OPTIMIZATIONS =====

// Lazy load images if any
if ('IntersectionObserver' in window) {
    const imageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.src = img.dataset.src || img.src;
                observer.unobserve(img);
            }
        });
    });
    
    document.querySelectorAll('img[data-src]').forEach(img => imageObserver.observe(img));
}

console.log('✓ Application initialized successfully');
