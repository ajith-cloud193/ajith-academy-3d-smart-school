// ===== AJITH ACADEMY - SLIDE 2 ANIMATION =====

document.addEventListener("DOMContentLoaded", () => {

    const visual = document.querySelector(".about-visual");
    const building = document.querySelector(".about-building");

    if (!visual || !building) return;

    // Interactive 3D Mouse Movement
    visual.addEventListener("mousemove", (event) => {

        const rect = visual.getBoundingClientRect();

        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;

        const rotateY = (x - 0.5) * 25;
        const rotateX = (0.5 - y) * 20;

        building.style.transform =
    `rotateX(${rotateX}deg)
     rotateY(${rotateY}deg)
     translateY(-10px)`;
    });

    // Reset Animation
    visual.addEventListener("mouseleave", () => {
        building.style.transform = "";
    });

});
(() => {
    const tiltCards = document.querySelectorAll(
        ".about-cards > div"
    );

    tiltCards.forEach(card => {
        card.addEventListener("pointermove", (event) => {
            const rect = card.getBoundingClientRect();

            const x = event.clientX - rect.left;
            const y = event.clientY - rect.top;

            const rotateY = ((x / rect.width) - 0.5) * 15;
            const rotateX = ((y / rect.height) - 0.5) * -15;

            card.style.transform =
                `perspective(800px)
                 rotateX(${rotateX}deg)
                 rotateY(${rotateY}deg)
                 translateY(-12px) scale(1.04)`;
        });

        card.addEventListener("pointerleave", () => {
            card.style.transform = "";
        });
    });
})();
// CONTACT FORM
const contactForm = document.getElementById("contactForm");

if (contactForm) {
    contactForm.addEventListener("submit", function (event) {
        event.preventDefault();

        alert("Thank you! Your message has been received.");
        contactForm.reset();
    });
}

// CAMPUS LIFE SCROLL ANIMATION
const campusCards = document.querySelectorAll(".campus-card, .academic-card");

const cardObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (entry.isIntersecting) {
            entry.target.classList.add("show");
        }
    });
}, { threshold: 0.2 });

campusCards.forEach((card) => {
    cardObserver.observe(card);
});
// CAMPUS LIFE ANIMATED SCENE
const campusCanvas = document.getElementById("campus3d");

if (campusCanvas) {
    const ctx = campusCanvas.getContext("2d");

    function drawCampus() {
        const w = campusCanvas.clientWidth;
        const h = campusCanvas.clientHeight;

        if (!w || !h) {
            requestAnimationFrame(drawCampus);
            return;
        }

        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        if (campusCanvas.width !== w * dpr ||
            campusCanvas.height !== h * dpr) {
            campusCanvas.width = w * dpr;
            campusCanvas.height = h * dpr;
        }

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        // Ground
        ctx.fillStyle = "#238b45";
        ctx.fillRect(0, h * 0.68, w, h * 0.32);

        // School building
        ctx.fillStyle = "#f4d29b";
        ctx.fillRect(w * 0.30, h * 0.20, w * 0.40, h * 0.45);

        // Roof
        ctx.fillStyle = "#c94b38";
        ctx.beginPath();
        ctx.moveTo(w * 0.25, h * 0.20);
        ctx.lineTo(w * 0.50, h * 0.04);
        ctx.lineTo(w * 0.75, h * 0.20);
        ctx.closePath();
        ctx.fill();

        // Windows
        ctx.fillStyle = "#35b9df";
        for (let x = 0; x < 3; x++) {
            ctx.fillRect(w * (0.36 + x * 0.12), h * 0.30, w * 0.07, h * 0.12);
        }

        // Door
        ctx.fillStyle = "#80502d";
        ctx.fillRect(w * 0.46, h * 0.48, w * 0.08, h * 0.17);

        // Swimming pool
        ctx.fillStyle = "#16c5ed";
        ctx.fillRect(w * 0.76, h * 0.72, w * 0.17, h * 0.14);

        // Football ground
        ctx.fillStyle = "#176c37";
        ctx.fillRect(w * 0.05, h * 0.73, w * 0.24, h * 0.17);

        ctx.strokeStyle = "white";
        ctx.strokeRect(w * 0.05, h * 0.73, w * 0.24, h * 0.17);

        // Animated football
        const t = Date.now() * 0.002;
        const bx = w * 0.12 + Math.sin(t) * w * 0.07;
        const by = h * 0.81 + Math.abs(Math.sin(t * 2)) * -h * 0.03;

        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.arc(bx, by, 8, 0, Math.PI * 2);
        ctx.fill();

        // Trees
        for (let i = 0; i < 4; i++) {
            const x = w * (0.08 + i * 0.24);

            ctx.fillStyle = "#79502b";
            ctx.fillRect(x, h * 0.43, 9, h * 0.25);

            ctx.fillStyle = "#126b36";
            ctx.beginPath();
            ctx.arc(x + 4, h * 0.40, 22, 0, Math.PI * 2);
            ctx.fill();
        }
// STUDENTS PLAYING IN CAMPUS
function drawStudent(x, y, shirt, phase) {
    const bounce = Math.sin(Date.now() * 0.006 + phase) * 4;

    ctx.save();
    ctx.translate(x, y + bounce);

    // Head
    ctx.fillStyle = "#e8ad82";
    ctx.beginPath();
    ctx.arc(0, -30, 8, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = "#29201b";
    ctx.beginPath();
    ctx.arc(0, -34, 8, Math.PI, 0);
    ctx.fill();

    // Shirt
    ctx.fillStyle = shirt;
    ctx.fillRect(-7, -21, 14, 23);

    // Arms
    ctx.strokeStyle = "#e8ad82";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-7, -15);
    ctx.lineTo(-15, -5);
    ctx.moveTo(7, -15);
    ctx.lineTo(15, -5);
    ctx.stroke();

    // Legs
    ctx.strokeStyle = "#26364a";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-4, 2);
    ctx.lineTo(-9, 15);
    ctx.moveTo(4, 2);
    ctx.lineTo(9, 15);
    ctx.stroke();

    ctx.restore();
}

// DYNAMIC STUDENT MOVEMENT
const motion = Date.now() * 0.0005;

drawStudent(w * (0.10 + Math.sin(motion) * 0.025), h * 0.82, "#ffcc33", 0);

drawStudent(w * (0.20 + Math.sin(motion + 2) * 0.025), h * 0.82, "#ffffff", 2);

drawStudent(w * (0.14 + Math.sin(motion + 4) * 0.025), h * 0.88, "#e94b4b", 4);

drawStudent(w * (0.24 + Math.sin(motion + 6) * 0.025), h * 0.88, "#3978ed", 6);
// MOVING FOOTBALL ANIMATION
const ballX = w * (0.08 + (Math.sin(Date.now() * 0.002) + 1) * 0.07);
const ballY = h * 0.82 + Math.abs(Math.sin(Date.now() * 0.005)) * -8;

ctx.fillStyle = "#ffffff";
ctx.beginPath();
ctx.arc(ballX, ballY, 9, 0, Math.PI * 2);
ctx.fill();

ctx.fillStyle = "#222222";
ctx.beginPath();
ctx.arc(ballX, ballY, 3, 0, Math.PI * 2);
ctx.fill();
// ANIMATED SWIMMERS
const swimTime = Date.now() * 0.003;

for (let i = 0; i < 3; i++) {
    const sx = w * (0.79 + i * 0.045);
    const sy = h * 0.78 + Math.sin(swimTime + i * 2) * 5;

    // Swimmer head
    ctx.fillStyle = "#f2bd91";
    ctx.beginPath();
    ctx.arc(sx, sy, 5, 0, Math.PI * 2);
    ctx.fill();

    // Swimmer body
    ctx.strokeStyle = "#ffdf55";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx, sy + 5);
    ctx.lineTo(sx + 9, sy + 10);
    ctx.stroke();

    // Water ripples
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(sx + 4, sy + 13, 11, 3, 0, 0, Math.PI * 2);
    ctx.stroke();
}
// STUDENTS WALKING AROUND CAMPUS
const walkTime = Date.now() * 0.0005;

drawStudent(
    w * (0.55 + Math.sin(walkTime) * 0.025),
    h * 0.88,
    "#ff8c42",
    1
);

drawStudent(
    w * (0.65 + Math.sin(walkTime + 2) * 0.025),
    h * 0.88,
    "#8b65d6",
    3
);
        requestAnimationFrame(drawCampus);
    }

    drawCampus();
}