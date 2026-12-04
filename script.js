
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

// EXERCISE CONFIGURATION

const totalExercises = 48;
const itemsPerPage = 16;

// Danh sách những bài đã hoàn thành
const availableExercises = [1, 2, 3, 4];

let currentPage = 1;

const totalPages = Math.ceil(
    totalExercises / itemsPerPage
);

const grid = document.getElementById("exerciseGrid");
const pagination = document.getElementById("pagination");
const pageInfo = document.getElementById("pageInfo");

// RENDER EXERCISES

function renderExercises() {
    grid.innerHTML = "";

    const start = (currentPage - 1) * itemsPerPage;
    const end = Math.min(
        start + itemsPerPage,
        totalExercises
    );

    for (let i = start; i < end; i++) {
        const number = i + 1;
        const id = String(number).padStart(2, "0");

        const available =
            availableExercises.includes(number);

        const card = document.createElement(
            available ? "a" : "div"
        );

        card.className = available
            ? "card"
            : "card disabled";

        if (available) {
            card.href = `Bai${id}/Bai${id}.html`;
        }

        card.innerHTML = `
            <div class="card-header">
                <span>EXERCISE</span>
                <span>${available ? "↗" : "🔒"}</span>
            </div>

            <h2>${id}</h2>

            <p>
                ${available
                    ? `Bài tập HTML ${id}`
                    : "Chưa có bài tập"}
            </p>
        `;

        grid.appendChild(card);
    }

    pageInfo.textContent =
        `Trang ${currentPage}/${totalPages} · Bài ${start + 1} - ${end}`;

    renderPagination();
}

// RENDER PAGINATION

function renderPagination() {
    pagination.innerHTML = "";

    createPageButton(
        "←",
        currentPage - 1,
        currentPage === 1
    );

    for (let i = 1; i <= totalPages; i++) {
        createPageButton(String(i), i);
    }

    createPageButton(
        "→",
        currentPage + 1,
        currentPage === totalPages
    );
}

// CREATE BUTTON

function createPageButton(label, page, disabled = false) {
    const button = document.createElement("button");

    button.textContent = label;
    button.disabled = disabled;

    if (label === String(currentPage)) {
        button.classList.add("active");
    }

    button.addEventListener("click", () => {
        currentPage = page;
        renderExercises();
    });

    pagination.appendChild(button);
}

// INITIALIZE

renderExercises();
