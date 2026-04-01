import { cycleAnimationSpeed, elements, generateRandomInput, initializeUI, toggleNavigation, toggleTheme } from "./ui.js";
import { createVisualizers } from "./visualizers.js";

initializeUI();

const visualizers = createVisualizers();

elements.themeToggle.addEventListener("click", toggleTheme);
elements.speedToggle.addEventListener("click", cycleAnimationSpeed);
elements.menuToggle.addEventListener("click", toggleNavigation);
elements.randomGenerateButton.addEventListener("click", generateRandomInput);
elements.clearButton.addEventListener("click", visualizers.clear);

elements.navButtons.forEach((button) => {
    button.addEventListener("click", async () => {
        const action = button.dataset.action;
        const runner = visualizers[action];

        if (!runner) {
            return;
        }

        await runner();
    });
});
