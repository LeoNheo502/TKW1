
// Gradient tracking + exercise pagination
(() => {
    "use strict";

    function init() {
        let mouseX = window.innerWidth / 2;
        let mouseY = window.innerHeight * 0.4;
        let currentX = mouseX;
        let currentY = mouseY;

        window.addEventListener("pointermove", (event) => {
            mouseX = event.clientX;
            mouseY = event.clientY;
        });

        function animate() {
            currentX += (mouseX - currentX) * 0.08;
            currentY += (mouseY - currentY) * 0.08;

            document.documentElement.style.setProperty(
                "--mouse-x", `${currentX}px`
            );

            document.documentElement.style.setProperty(
                "--mouse-y", `${currentY}px`
            );

            window.requestAnimationFrame(animate);
        }

        animate();

        const grid = document.getElementById("exerciseGrid");
        const pagination = document.getElementById("pagination");
        const pageInfo = document.getElementById("pageInfo");

        if (!grid || !pagination || !pageInfo) {
            console.error(
                "Missing exerciseGrid, pagination or pageInfo in index.html"
            );
            return;
        }

        const totalExercises = 48;
        const itemsPerPage = 16;
        const availableExercises = [1, 2, 3, 4, 5, 6];
        const totalPages = Math.ceil(totalExercises / itemsPerPage);

        let currentPage = 1;

        function element(tag, className, text) {
            const node = document.createElement(tag);

            if (className) node.className = className;
            if (text !== undefined) node.textContent = text;

            return node;
        }

        function render() {
            grid.textContent = "";
            pagination.textContent = "";

            const start = (currentPage - 1) * itemsPerPage + 1;
            const end = Math.min(
                start + itemsPerPage - 1,
                totalExercises
            );

            for (let number = start; number <= end; number++) {
                const id = String(number).padStart(2, "0");

                const available =
                    availableExercises.includes(number);

                const card = element(
                    available ? "a" : "div",
                    available ? "card" : "card disabled"
                );

                if (available) {
                    card.href = `./Bai${id}/Bai${id}.html`;
                }

                const header = element("div", "card-header");

                header.appendChild(
                    element("span", "", "EXERCISE")
                );

                header.appendChild(
                    element("span", "", available ? "↗" : "🔒")
                );

                card.appendChild(header);

                card.appendChild(
                    element("h2", "", id)
                );

                card.appendChild(
                    element(
                        "p",
                        "",
                        available
                            ? `Bài tập HTML ${id}`
                            : "Chưa có bài tập"
                    )
                );

                grid.appendChild(card);
            }

            function button(label, target, disabled = false) {
                const btn = element(
                    "button",
                    label === String(currentPage) ? "active" : "",
                    label
                );

                btn.type = "button";
                btn.disabled = disabled;

                btn.addEventListener("click", () => {
                    if (target < 1 || target > totalPages) return;

                    currentPage = target;
                    render();
                });

                pagination.appendChild(btn);
            }

            button("←", currentPage - 1, currentPage === 1);

            for (let i = 1; i <= totalPages; i++) {
                button(String(i), i);
            }

            button(
                "→",
                currentPage + 1,
                currentPage === totalPages
            );

            pageInfo.textContent =
                `Trang ${currentPage}/${totalPages} · Bài ${start} - ${end}`;
        }

        render();
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            init,
            { once: true }
        );
    } else {
        init();
    }
})();
