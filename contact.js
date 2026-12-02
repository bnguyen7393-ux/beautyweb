"use strict";

const form = document.querySelector(".contact-form");
if (!(form instanceof HTMLFormElement)) {
  throw new Error("Contact form was not found.");
}

const nameField = form.elements.namedItem("name");
const emailField = form.elements.namedItem("email");
const messageField = form.elements.namedItem("message");
const statusMessage = form.querySelector(".form-status");

if (
  !(nameField instanceof HTMLInputElement) ||
  !(emailField instanceof HTMLInputElement) ||
  !(messageField instanceof HTMLTextAreaElement) ||
  !(statusMessage instanceof HTMLElement)
) {
  throw new Error("Contact form fields or status message are missing.");
}

const fields = [nameField, emailField, messageField];
const controls = Array.from(form.querySelectorAll("input, textarea, button"));

fields.forEach((field) => {
  field.addEventListener("input", () => {
    field.setCustomValidity("");
    statusMessage.textContent = "";
    statusMessage.removeAttribute("data-state");
  });
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  fields.forEach((field) => field.setCustomValidity(""));
  if (!nameField.value.trim()) {
    nameField.setCustomValidity("Please enter your name.");
  }
  if (!emailField.value.trim()) {
    emailField.setCustomValidity("Please enter your email address.");
  } else if (emailField.validity.typeMismatch) {
    emailField.setCustomValidity("Please enter a valid email address.");
  }
  if (!messageField.value.trim()) {
    messageField.setCustomValidity("Please enter a message.");
  }

  if (!form.reportValidity()) {
    statusMessage.textContent = "Please correct the highlighted fields.";
    statusMessage.dataset.state = "error";
    return;
  }

  const formData = new FormData(form);
  const originalDisabledStates = controls.map((control) => control.disabled);
  controls.forEach((control) => {
    control.disabled = true;
  });
  form.setAttribute("aria-busy", "true");
  statusMessage.textContent = "Sending your message...";
  statusMessage.dataset.state = "pending";

  try {
    const response = await fetch(form.action, {
      method: form.method.toUpperCase(),
      body: formData,
      headers: { Accept: "application/json, text/plain, */*" },
    });

    if (!response.ok) {
      throw new Error(`The server responded with status ${response.status}.`);
    }

    form.reset();
    statusMessage.textContent = "Your message was sent successfully.";
    statusMessage.dataset.state = "success";
  } catch (error) {
    const detail = error instanceof Error ? ` ${error.message}` : "";
    statusMessage.textContent = `Unable to send your message.${detail} Please try again.`;
    statusMessage.dataset.state = "error";
  } finally {
    controls.forEach((control, index) => {
      control.disabled = originalDisabledStates[index];
    });
    form.removeAttribute("aria-busy");
  }
});