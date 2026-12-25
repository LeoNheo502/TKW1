
const totalSessions = 16;
const itemsPerPage = 16;

const sessions = {
    1: {
        title: "Ngày 04/12/2026",
        description: "06 bài trên lớp / 04 bài Lab 1"
    },
    2: {
        title: "Ngày 11/12/2026",
        description: "06 bài trên lớp / 06 bài Lab 2"
    },
    3: {
        title: "Ngày 18/12/2026",
        description: "05 bài trên lớp / Không có Lab"
    },
    4: {
        title: "Ngày 25/12/2026",
        description: ""
    },
};

let currentPage = 1;

const totalPages = Math.ceil(
    totalSessions / itemsPerPage
);

const grid = document.getElementById("exerciseGrid");
const pagination = document.getElementById("pagination");
const pageInfo = document.getElementById("pageInfo");

function renderSessions() {
    grid.innerHTML = "";

    const start = (currentPage - 1) * itemsPerPage;
    const end = Math.min(
        start + itemsPerPage,
        totalSessions
    );

    for (let i = start; i < end; i++) {
        const number = i + 1;
        const id = String(number).padStart(2, "0");

        const session = sessions[number];
        const available = Boolean(session);

        const card = document.createElement(
            available ? "a" : "div"
        );

        card.className = available
            ? "card"
            : "card disabled";

        if (available) {
            card.href = `./Buoi${id}/index.html`;
        }

        card.innerHTML = `
            <h2>${id}</h2>

            <h3>
                Buổi ${id} ${available ? "↗" : ""}
            </h3>

            <p>
                ${available
                    ? session.title
                    : "Chưa cập nhật"}
            </p>

            <p>
                ${available
                    ? session.description
                    : ""}
            </p>
        `;

        grid.appendChild(card);
    }

    pageInfo.textContent =
        `TRANG ${currentPage} / ${totalPages}`;

    renderPagination();
}

function renderPagination() {
    pagination.innerHTML = "";

    if (totalPages <= 1) return;

    createButton(
        "←",
        currentPage - 1,
        currentPage === 1
    );

    for (let i = 1; i <= totalPages; i++) {
        createButton(String(i), i);
    }

    createButton(
        "→",
        currentPage + 1,
        currentPage === totalPages
    );
}

function createButton(label, page, disabled = false) {
    const button = document.createElement("button");

    button.textContent = label;
    button.disabled = disabled;

    if (label === String(currentPage)) {
        button.classList.add("active");
    }

    button.addEventListener("click", () => {
        currentPage = page;
        renderSessions();
    });

    pagination.appendChild(button);
}

renderSessions();
