const form = document.querySelector("#planner-form");
const ingredientList = document.querySelector("#ingredient-list");
const resultsSection = document.querySelector("#results-section");
const results = document.querySelector("#results");
const submitButton = document.querySelector("#submit-button");
const toast = document.querySelector("#toast");
let toastTimer;

function addIngredientRow(values = {}) {
  const row = document.createElement("div");
  row.className = "ingredient-row";
  row.innerHTML = `
    <input class="ingredient-name" type="text" maxlength="40" placeholder="食材名（例：鶏もも肉）" aria-label="食材名">
    <input class="ingredient-amount" type="number" min="0.1" max="100000" step="0.1" placeholder="量" aria-label="在庫量">
    <div class="select-wrap">
      <select class="ingredient-unit" aria-label="量の単位"><option value="g">g</option><option value="個">個</option><option value="本">本</option></select>
      <span class="select-chevron" aria-hidden="true">⌄</span>
    </div>
    <button type="button" class="remove-ingredient" aria-label="この食材を削除">×</button>`;
  row.querySelector(".ingredient-name").value = values.name || "";
  row.querySelector(".ingredient-amount").value = values.amount || "";
  row.querySelector(".ingredient-unit").value = values.unit || "g";
  row.querySelector(".remove-ingredient").addEventListener("click", () => {
    if (ingredientList.children.length === 1) {
      row.querySelector(".ingredient-name").value = "";
      row.querySelector(".ingredient-amount").value = "";
    } else row.remove();
  });
  ingredientList.append(row);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 4200);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function formatAmount(value) {
  return Number.isInteger(value) ? String(value) : String(Math.round(value * 10) / 10);
}

function renderPlan(plan, index) {
  const card = document.createElement("article");
  card.className = "plan-card";
  const dishes = ["主食", "主菜", "副菜", "汁物"].map((course) => plan.dishes.find((dish) => dish.course === course));
  card.innerHTML = `
    <div class="plan-card-top">
      <p class="plan-kicker">IDEA 0${index + 1}</p>
      <h3>${escapeHtml(plan.title)}</h3>
      <p class="plan-style">${escapeHtml(plan.style)}</p>
    </div>
    <div class="plan-dishes">${dishes.map((dish) => `
      <div class="plan-dish-row"><span class="dish-course">${escapeHtml(dish.course)}</span><span class="dish-name">${escapeHtml(dish.name)}</span></div>`).join("")}</div>
    <div class="plan-summary">
      <span class="plan-time" aria-label="調理時間の目安">◷ ${escapeHtml(plan.totalMinutes)}分</span>
      <p class="plan-reason">${escapeHtml(plan.reason)}</p>
    </div>
    <div class="plan-card-actions"><button type="button" class="select-plan">この案の材料・作り方を見る</button></div>
    <div class="plan-details" hidden>
      ${dishes.map((dish) => `
        <section class="detail-dish">
          <h4><span>${escapeHtml(dish.course)}</span>${escapeHtml(dish.name)}</h4>
          <p class="detail-subtitle">材料</p>
          <ul class="detail-ingredients">${dish.ingredients.map((item) => `<li>${escapeHtml(item.name)} ${formatAmount(item.amount)}${escapeHtml(item.unit)}</li>`).join("")}</ul>
          <p class="detail-subtitle">作り方</p>
          <ol class="detail-steps">${dish.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol>
        </section>`).join("")}
      <section class="shopping-area">
        <button type="button" class="shopping-trigger">不足食材から買い物リストを作る</button>
        <div class="shopping-content" hidden>
        <h4>買い物リスト</h4>
        ${plan.shoppingList.length
          ? `<ul class="shopping-list">${plan.shoppingList.map((item) => `<li><span>${escapeHtml(item.name)}</span><span>${formatAmount(item.amount)}${escapeHtml(item.unit)}</span></li>`).join("")}</ul>`
          : `<p class="shopping-empty">家にある食材と基本調味料で作れます。</p>`}
        ${plan.shortages.length ? `<p class="shortage-note">入力した食材の量では不足するものがあります。${plan.shortages.map((item) => `${escapeHtml(item.name)} ${formatAmount(item.amount)}${escapeHtml(item.unit)}${item.note ? `（${escapeHtml(item.note)}）` : ""}`).join("、")}</p>` : ""}
        </div>
      </section>
    </div>`;
  const button = card.querySelector(".select-plan");
  const detail = card.querySelector(".plan-details");
  const shoppingButton = card.querySelector(".shopping-trigger");
  const shoppingContent = card.querySelector(".shopping-content");
  button.addEventListener("click", () => {
    const opening = detail.hidden;
    detail.hidden = !opening;
    card.classList.toggle("selected", opening);
    button.textContent = opening ? "詳細を閉じる" : "この案の材料・作り方を見る";
  });
  shoppingButton.addEventListener("click", () => {
    shoppingContent.hidden = false;
    shoppingButton.hidden = true;
  });
  return card;
}

function collectInput() {
  const ingredients = [...ingredientList.querySelectorAll(".ingredient-row")]
    .map((row) => ({
      name: row.querySelector(".ingredient-name").value.trim(),
      amount: Number(row.querySelector(".ingredient-amount").value),
      unit: row.querySelector(".ingredient-unit").value
    }))
    .filter((item) => item.name || rowHasValue(item));
  return {
    ingredients,
    servings: Number(document.querySelector("#servings").value),
    mealTime: document.querySelector("#meal-time").value,
    staple: document.querySelector("#staple").value,
    cuisine: document.querySelector("#cuisine").value,
    timeLimit: document.querySelector('input[name="timeLimit"]:checked')?.value
      ? Number(document.querySelector('input[name="timeLimit"]:checked').value)
      : null,
    excludedIngredients: document.querySelector("#excluded").value.trim()
  };
}

function rowHasValue(item) {
  return Boolean(item.name) && Number.isFinite(item.amount) && item.amount > 0;
}

function validateIngredients(ingredients) {
  if (!ingredients.length) return "使いたい食材を1つ以上入力してください。";
  for (const item of ingredients) {
    if (!item.name) return "食材名を入力してください。";
    if (!Number.isFinite(item.amount) || item.amount <= 0) return `${item.name}の量を入力してください。`;
  }
  return null;
}

document.querySelector("#add-ingredient").addEventListener("click", () => addIngredientRow());
addIngredientRow();

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const input = collectInput();
  const validationError = validateIngredients(input.ingredients);
  if (validationError) {
    showToast(validationError);
    return;
  }

  submitButton.disabled = true;
  submitButton.querySelector("span:first-child").textContent = "献立を考えています…";
  resultsSection.hidden = false;
  results.innerHTML = Array.from({ length: 3 }, () => `
    <div class="loading-card"><div class="loading-content"><div class="spinner" aria-hidden="true"></div><span>食材の組み合わせを考えています</span></div></div>`).join("");
  resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });

  try {
    const response = await fetch("/api/meal-plans", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "献立を作れませんでした。");
    results.replaceChildren(...data.plans.map(renderPlan));
  } catch (error) {
    results.innerHTML = `<div class="loading-card"><div class="loading-content">${escapeHtml(error.message || "献立を作れませんでした。")}</div></div>`;
  } finally {
    submitButton.disabled = false;
    submitButton.querySelector("span:first-child").textContent = "献立を考える";
  }
});
