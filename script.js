// Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyDTo5tdfiiAngQxy9gXhiGEKqMIlJvsUYw",
    authDomain: "behizor-gosht.firebaseapp.com",
    projectId: "behizor-gosht",
    storageBucket: "behizor-gosht.firebasestorage.app",
    messagingSenderId: "881003429730",
    appId: "1:881003429730:web:1db6cccaeb321cbca8b63b",
    measurementId: "G-4019H1YM2K"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.database();

// Get Device Name
function getDeviceName() {
    const ua = navigator.userAgent;
    if (/iPhone/i.test(ua)) return "iPhone";
    if (/iPad/i.test(ua)) return "iPad";
    if (/Android/i.test(ua)) {
        if (/Samsung/i.test(ua)) return "Samsung";
        return "Android Device";
    }
    if (/Mac OS X/i.test(ua)) {
        if (/Safari/i.test(ua) && !/Chrome/i.test(ua)) return "Mac Safari";
        return "Mac OS";
    }
    if (/Windows/i.test(ua)) return "Windows PC";
    if (/Chrome/i.test(ua)) return "Chrome Browser";
    if (/Firefox/i.test(ua)) return "Firefox Browser";
    if (/Safari/i.test(ua)) return "Safari Browser";
    return "Noma'lum qurilma";
}

// Format Date
function getCurrentTime() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}`;
}

// Track Visit on load
function trackVisit() {
    // Only track once per session
    if (!sessionStorage.getItem('visited')) {
        // Increment global visits
        db.ref('analytics/visits').set(firebase.database.ServerValue.increment(1));
        
        // Add to history
        db.ref('analytics/history').push({
            time: getCurrentTime(),
            action: "Tashrif",
            device: getDeviceName(),
            timestamp: firebase.database.ServerValue.TIMESTAMP
        });
        
        sessionStorage.setItem('visited', 'true');
    }
}

// Track Clicks
function trackClick(btnName) {
    // Increment global button clicks
    db.ref('analytics/clicks/' + btnName).set(firebase.database.ServerValue.increment(1));
    
    // Add to history
    db.ref('analytics/history').push({
        time: getCurrentTime(),
        action: `Bosdi: ${btnName}`,
        device: getDeviceName(),
        timestamp: firebase.database.ServerValue.TIMESTAMP
    });
}

let clicksChartInstance = null;

// Render Analytics UI
async function renderAnalytics() {
    try {
        const snapshot = await db.ref('analytics').once('value');
        const data = snapshot.val() || { visits: 0, clicks: {}, history: {} };
        
        // Total stats
        document.getElementById('total-visits').textContent = data.visits || 0;
        
        const clicks = data.clicks || {
            "Telefon": 0, "Telegram kanal": 0, "Telegram admin": 0, "Instagram": 0, "Location": 0
        };
        const totalClicks = Object.values(clicks).reduce((a, b) => a + b, 0);
        document.getElementById('total-clicks').textContent = totalClicks;
        
        // Populate Table
        const historyObj = data.history || {};
        // Convert to array, sort by newest, and keep only last 50
        const historyArr = Object.values(historyObj)
            .sort((a, b) => b.timestamp - a.timestamp)
            .slice(0, 50);
            
        const tbody = document.getElementById('actions-tbody');
        tbody.innerHTML = '';
        
        historyArr.forEach(item => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${item.time}</td>
                <td>${item.action}</td>
                <td>${item.device}</td>
            `;
            tbody.appendChild(tr);
        });
        
        // Empty state if no history
        if (historyArr.length === 0) {
            tbody.innerHTML = `<tr><td colspan="3" style="text-align:center;">Hali ma'lumot yo'q</td></tr>`;
        }

        // Render Chart
        const ctx = document.getElementById('clicksChart').getContext('2d');
        
        // Destroy previous instance if it exists
        if (clicksChartInstance) {
            clicksChartInstance.destroy();
        }
        
        const labels = ["Telefon", "Telegram kanal", "Telegram admin", "Instagram", "Location"];
        const chartData = labels.map(label => clicks[label] || 0);
        
        // Nice premium colors
        const bgColors = [
            '#0d6d00', // Green
            '#2b9348', // Lighter Green
            '#f39c12', // Orange
            '#3498db', // Blue
            '#e74c3c'  // Red
        ];
        
        clicksChartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Tugma bosishlari',
                    data: chartData,
                    backgroundColor: bgColors,
                    borderRadius: 6,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { stepSize: 1 }
                    }
                }
            }
        });
    } catch (error) {
        console.error("Firebase'dan ma'lumot olishda xatolik:", error);
    }
}


// Analytics Modal Functions
function openAnalyticsModal() {
    const modal = document.getElementById('analytics-modal');
    modal.classList.add('show');
    document.body.style.overflow = 'hidden'; // Prevent background scrolling
    
    // Always show login first when opening
    document.getElementById('analytics-login').style.display = 'block';
    document.getElementById('analytics-data').style.display = 'none';
    document.getElementById('analytics-error').textContent = '';
    document.getElementById('analytics-password').value = '';
}

function checkPassword() {
    const passwordInput = document.getElementById('analytics-password').value;
    const errorMsg = document.getElementById('analytics-error');
    const loginSection = document.getElementById('analytics-login');
    const dataSection = document.getElementById('analytics-data');

    if (passwordInput === '12345678') {
        errorMsg.textContent = '';
        loginSection.style.display = 'none';
        dataSection.style.display = 'block';
        
        // Render data before showing
        renderAnalytics();
    } else {
        errorMsg.textContent = 'Parol noto\\'g\\'ri! Qaytadan urinib ko\\'ring.';
        // Shake animation for error
        const inputWrapper = document.querySelector('.password-input-wrapper');
        inputWrapper.style.transform = 'translateX(-5px)';
        setTimeout(() => inputWrapper.style.transform = 'translateX(5px)', 100);
        setTimeout(() => inputWrapper.style.transform = 'translateX(-5px)', 200);
        setTimeout(() => inputWrapper.style.transform = 'translateX(0)', 300);
    }
}

function closeAnalyticsModal() {
    const modal = document.getElementById('analytics-modal');
    modal.classList.remove('show');
    document.body.style.overflow = '';
}

// Security Modal Functions
function showSecurityModal() {
    const modal = document.getElementById('security-modal');
    modal.classList.add('show');
}

function closeModal() {
    const modal = document.getElementById('security-modal');
    modal.classList.remove('show');
}

// Close modal when clicking outside of it
window.onclick = function(event) {
    const modal = document.getElementById('security-modal');
    if (event.target === modal) {
        closeModal();
    }
}

// Init on DOM Load
document.addEventListener('DOMContentLoaded', () => {
    // Add random interaction to animations for more natural feel
    const animatedBtns = document.querySelectorAll('.animated-btn');
    animatedBtns.forEach((btn, index) => {
        // Start animations with different delays so they don't all pulse at the exact same time initially
        btn.style.animationDelay = `${index * 0.5}s`;
    });
    
    // Track page visit
    trackVisit();
});
