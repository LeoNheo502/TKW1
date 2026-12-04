
let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight * 0.4;

let currentX = mouseX;
let currentY = mouseY;

const speed = 0.08;

window.addEventListener("pointermove", (event) => {
    mouseX = event.clientX;
    mouseY = event.clientY;
});

function animate() {
    currentX += (mouseX - currentX) * speed;
    currentY += (mouseY - currentY) * speed;

    document.documentElement.style.setProperty(
        "--mouse-x", `${currentX}px`
    );

    document.documentElement.style.setProperty(
        "--mouse-y", `${currentY}px`
    );

    requestAnimationFrame(animate);
}

animate();
