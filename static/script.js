const hero = document.querySelector(".hero");

if (hero) {
  const canvas = document.createElement("canvas");
  canvas.className = "orbit-starfield";
  canvas.setAttribute("aria-hidden", "true");

  Object.assign(canvas.style, {
    position: "absolute",
    inset: "0",
    width: "100%",
    height: "100%",
    zIndex: "0",
    pointerEvents: "none",
  });

  hero.prepend(canvas);

  const context = canvas.getContext("2d");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let stars = [];
  let width = 0;
  let height = 0;

  function resizeCanvas() {
    const bounds = hero.getBoundingClientRect();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    width = bounds.width;
    height = bounds.height;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const starCount = Math.max(50, Math.floor((width * height) / 9000));

    stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: Math.random() * 1.3 + 0.35,
      phase: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.8 + 0.3,
    }));

    drawStars(0);
  }

  function drawStars(time) {
    context.clearRect(0, 0, width, height);

    for (const star of stars) {
      const twinkle = reducedMotion.matches
        ? 0.7
        : 0.4 + Math.abs(Math.sin(time * 0.001 * star.speed + star.phase)) * 0.6;

      context.beginPath();
      context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      context.fillStyle = `rgba(230, 238, 255, ${twinkle})`;
      context.fill();
    }

    if (!reducedMotion.matches) {
      requestAnimationFrame(drawStars);
    }
  }

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  reducedMotion.addEventListener("change", resizeCanvas);
}

const destinationDialog = document.createElement("dialog");
destinationDialog.className = "destination-dialog";
destinationDialog.innerHTML = `
  <button class="dialog-close" type="button" aria-label="Close">×</button>
  <p class="eyebrow">DESTINATION BRIEFING</p>
  <h2 class="dialog-title"></h2>
  <p class="dialog-distance"></p>
  <p class="dialog-description"></p>

  <form class="booking-form">
    <label>
      Full name
      <input name="name" type="text" autocomplete="name" required>
    </label>

    <label>
      Email address
      <input name="email" type="email" autocomplete="email" required>
    </label>

    <label>
      Travel date
      <input name="date" type="date" required>
    </label>

    <label>
      Travelers
      <select name="travelers">
        <option value="1">1 traveler</option>
        <option value="2">2 travelers</option>
        <option value="3">3 travelers</option>
        <option value="4">4 travelers</option>
      </select>
    </label>

    <button class="primary-button" type="submit">Request booking</button>
  </form>

  <p class="booking-confirmation" role="status" hidden></p>
`;

document.body.append(destinationDialog);

const destinationDescriptions = {
  "The Moon": "Explore a quiet world of ancient craters and unforgettable views of Earth.",
  "Mars": "Discover a rust-red landscape built for bold explorers and big dreams.",
  "Europa": "Journey to an icy moon hiding a mysterious ocean beneath its frozen surface.",
};

document.addEventListener("click", (event) => {
  const exploreLink = event.target.closest(".card-details a");
  if (!exploreLink) return;

  event.preventDefault();

  const card = exploreLink.closest(".destination-card");
  const name = card.querySelector("h3").textContent.trim();
  const distance = card.querySelector(".card-details p").textContent.trim();

  destinationDialog.querySelector(".dialog-title").textContent = name;
  destinationDialog.querySelector(".dialog-distance").textContent = distance;
  destinationDialog.querySelector(".dialog-description").textContent =
    destinationDescriptions[name] || "Your next adventure starts here.";

const bookingForm = destinationDialog.querySelector(".booking-form");
const bookingConfirmation = destinationDialog.querySelector(".booking-confirmation");

destinationDialog.querySelector(".booking-form").reset();
destinationDialog.querySelector(".booking-form").hidden = false;
destinationDialog.querySelector(".booking-confirmation").hidden = true;
destinationDialog.querySelector(".booking-confirmation").textContent = "";


  destinationDialog.showModal();
});

destinationDialog.querySelector(".dialog-close").addEventListener("click", () => {
  destinationDialog.close();
});

destinationDialog.addEventListener("click", (event) => {
  if (event.target === destinationDialog) {
    destinationDialog.close();
  }
});

const bookingForm = destinationDialog.querySelector(".booking-form");
const bookingConfirmation = destinationDialog.querySelector(".booking-confirmation");

bookingForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const submitButton = bookingForm.querySelector('button[type="submit"]');
  const formData = new FormData(bookingForm);

  const booking = {
    name: String(formData.get("name") || "").trim(),
    email: String(formData.get("email") || "").trim(),
    date: String(formData.get("date") || ""),
    travelers: Number(formData.get("travelers")),
    destination: destinationDialog
      .querySelector(".dialog-title")
      .textContent.trim(),
  };

  submitButton.disabled = true;
  bookingConfirmation.hidden = true;

  try {
    const response = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(booking),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "The request could not be saved.");
    }

    bookingConfirmation.textContent = result.message;
    bookingForm.hidden = true;
    bookingConfirmation.hidden = false;
  } catch {
    bookingConfirmation.textContent =
      "Could not save the request. Check that the Flask server is running, then try again.";
    bookingConfirmation.hidden = false;
  } finally {
    submitButton.disabled = false;
  }
});

